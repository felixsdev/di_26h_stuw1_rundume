// Wraps /api/chats, so pages don't need to know the URLs, and keeps an open
// chat live: new messages come in over Supabase Realtime (Broadcast, private
// topic per activity: chatTopic). The only file in app/ besides useAuth.ts
// that uses the Supabase client, and only for Realtime. Reading and sending
// still go through the API; the server broadcasts each saved message.
// Who may listen is checked by the policy on realtime.messages (Supabase
// project), with the login of the session cookie.
// Docs: https://supabase.com/docs/guides/realtime/authorization
//
// Usage:
//   const { chats, error } = await useChats();
//   const { chat, error, send } = await useChat(() => route.params.slug);

import type { RealtimeChannel } from "@supabase/supabase-js";

// The chats of the logged-in user, latest message first
export const useChats = async ({ lazy = true }: LoadOptions = {}) => {
	const { data: chats, error } = await useFetch("/api/chats", {
		key: "chats",
		lazy,
		getCachedData: staleWhileRevalidate,
	});
	return { chats, error };
};

// One chat with its latest messages, kept live while the page is open.
// Pass a getter, so the data is refetched when the slug changes
export const useChat = async (slug: MaybeRefOrGetter<string>) => {
	const supabase = useSupabaseClient();

	const request = useFetch<ChatDetail>(
		() => `/api/chats/${toValue(slug)}`,
		{
			key: () => `chat-${toValue(slug)}`,
			lazy: true,
			getCachedData: staleWhileRevalidate,
		},
	);
	const { data: chat, refresh } = request;

	// Adds a message once: the sender gets its own message from the POST and
	// from the broadcast. Replaced, not pushed: useFetch data is shallow
	const add = (message: ChatMessage) => {
		const current = chat.value;
		if (!current || current.messages.some(({ id }) => id === message.id))
			return;
		chat.value = { ...current, messages: [...current.messages, message] };
	};

	// Realtime only in the browser. Set up before the await below: after it,
	// Vue no longer knows which page the watcher and hooks belong to
	let channel: RealtimeChannel | null = null;
	const unsubscribe = () => {
		if (channel) supabase.removeChannel(channel);
		channel = null;
	};
	const subscribe = async (activityId: string) => {
		unsubscribe();
		// Hands the login of the session to Realtime, for the policy
		await supabase.realtime.setAuth();
		// Another chat (or none) was opened while waiting
		if (chat.value?.activity.id !== activityId) return;
		channel = supabase
			.channel(chatTopic(activityId), { config: { private: true } })
			.on("broadcast", { event: "message" }, ({ payload }) =>
				add(payload as ChatMessage),
			)
			// SUBSCRIBED again after a dropped connection too: load what was
			// missed in between (also what came between loading and listening)
			// A refused subscription (policy on realtime.messages) or a lost
			// connection shows in the console, the chat then only updates on reload
			.subscribe((status, err) => {
				if (status === "SUBSCRIBED") refresh();
				else if (status !== "CLOSED") console.error("Chat realtime:", status, err);
			});
	};

	if (import.meta.client) {
		const stop = watch(
			() => chat.value?.activity.id,
			(activityId) => (activityId ? subscribe(activityId) : unsubscribe()),
			{ immediate: true },
		);
		onBeforeUnmount(() => {
			stop();
			unsubscribe();
		});
	}

	await request;

	// Errors are thrown; use apiErrorMessage() to display them
	const send = async (body: string) => {
		const message = await $fetch<ChatMessage>(
			`/api/chats/${toValue(slug)}/messages`,
			{ method: "POST", body: { body } },
		);
		add(message);
	};

	return { chat, error: request.error, send };
};
