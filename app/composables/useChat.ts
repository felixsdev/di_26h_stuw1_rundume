// Wraps /api/chats and /api/direct, so pages don't need to know the URLs, and
// keeps chats live: new messages come in over Supabase Realtime (Broadcast,
// private topic per activity: chatTopic, and one per user for all their
// direct chats: directTopic). The only file in app/ besides useAuth.ts that
// uses the Supabase client, and only for Realtime. Reading and sending still
// go through the API; the server broadcasts each saved message.
// Who may listen is checked by the policy on realtime.messages (Supabase
// project), with the login of the session cookie.
// Docs: https://supabase.com/docs/guides/realtime/authorization
//
// Usage:
//   const { chats, error } = await useChats();
//   const { chat, error, send } = await useChat(() => route.params.slug);
//   const { chats, error } = await useDirectChats();
//   const { chat, error, send } = await useDirectChat(() => route.params.username);

import type { RealtimeChannel } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

// payload: a ChatMessage on activity topics, a DirectBroadcast on direct ones
type Listener = {
	onMessage: (payload: unknown) => void;
	// Listening (again, after a dropped connection too)
	onSubscribed: () => void;
};

// One channel per topic for the whole app: supabase-js hands out the same
// channel for the same topic, so the list and an open chat share it (both are
// mounted for a moment while the page changes). Closed once nobody listens.
// Only ever filled in the browser
const channels = new Map<
	string,
	{ channel: RealtimeChannel; listeners: Set<Listener> }
>();

// Returns a function that stops listening
const listen = (
	supabase: SupabaseClient,
	topic: string,
	listener: Listener,
) => {
	let entry = channels.get(topic);
	if (!entry) {
		const listeners = new Set<Listener>();
		const channel = supabase
			.channel(topic, { config: { private: true } })
			.on("broadcast", { event: "message" }, ({ payload }) => {
				for (const each of listeners) each.onMessage(payload);
			});
		const created = { channel, listeners };
		entry = created;
		channels.set(topic, created);

		// Hands the login of the session to Realtime (for the policy) first
		supabase.realtime.setAuth().then(() => {
			// Nobody listens anymore
			if (channels.get(topic) !== created) return;
			// A refused subscription (policy) or a lost connection shows in the
			// console; the chat then only updates on reload
			channel.subscribe((status, err) => {
				if (status === "SUBSCRIBED") {
					for (const each of listeners) each.onSubscribed();
				} else if (status !== "CLOSED") {
					console.error("Chat realtime:", status, err);
				}
			});
		});
	} else if (entry.channel.state === "joined") {
		listener.onSubscribed();
	}

	const own = entry;
	own.listeners.add(listener);
	return () => {
		own.listeners.delete(listener);
		if (own.listeners.size > 0 || channels.get(topic) !== own) return;
		channels.delete(topic);
		supabase.removeChannel(own.channel);
	};
};

// Listens to these topics while the page is open, and follows when the list
// changes. Call it before any await in a composable: after one, Vue no
// longer knows which page the watcher and hook belong to
const listenToTopics = (
	topics: () => string[],
	listener: (topic: string) => Listener,
) => {
	if (!import.meta.client) return;
	const supabase = useSupabaseClient();
	const stops = new Map<string, () => void>();

	const sync = (ids: string[]) => {
		for (const [id, stop] of stops) {
			if (ids.includes(id)) continue;
			stop();
			stops.delete(id);
		}
		for (const id of ids) {
			if (!stops.has(id)) stops.set(id, listen(supabase, id, listener(id)));
		}
	};

	const stopWatching = watch(
		() => topics().join(","),
		() => sync(topics()),
		{ immediate: true },
	);
	onBeforeUnmount(() => {
		stopWatching();
		sync([]);
	});
};

// The chats of the logged-in user, latest message first. A new message moves
// its chat to the top with that message
export const useChats = async ({ lazy = true }: LoadOptions = {}) => {
	const request = useFetch("/api/chats", {
		key: "chats",
		lazy,
		getCachedData: staleWhileRevalidate,
	});
	const { data: chats, refresh } = request;

	// Chats listened to before: SUBSCRIBED again means the connection was
	// lost, so load what was missed. Not on the first one, the list is fresh
	const seen = new Set<string>();
	listenToTopics(
		() => chats.value?.map((chat) => chatTopic(chat.id)) ?? [],
		(topic) => ({
			onMessage: (payload) => {
				const list = chats.value;
				const chat = list?.find(({ id }) => chatTopic(id) === topic);
				if (!list || !chat) return;
				const { body, username, createdAt } = payload as ChatMessage;
				// Replaced, not changed in place: useFetch data is shallow
				chats.value = [
					{ ...chat, lastMessage: { body, username, createdAt } },
					...list.filter((other) => other !== chat),
				];
			},
			onSubscribed: () => {
				if (seen.has(topic)) refresh();
				seen.add(topic);
			},
		}),
	);

	await request;
	return { chats, error: request.error };
};

// One chat with its latest messages, kept live while the page is open.
// Pass a getter, so the data is refetched when the slug changes
export const useChat = async (slug: MaybeRefOrGetter<string>) => {
	const request = useFetch<ChatDetail>(() => `/api/chats/${toValue(slug)}`, {
		key: () => `chat-${toValue(slug)}`,
		lazy: true,
		getCachedData: staleWhileRevalidate,
	});
	const { data: chat, refresh } = request;

	// Adds a message once: the sender gets its own message from the POST and
	// from the broadcast. Replaced, not pushed: useFetch data is shallow
	const add = (message: ChatMessage) => {
		const current = chat.value;
		if (!current || current.messages.some(({ id }) => id === message.id))
			return;
		chat.value = { ...current, messages: [...current.messages, message] };
	};

	listenToTopics(
		() => (chat.value ? [chatTopic(chat.value.activity.id)] : []),
		() => ({
			onMessage: (payload) => add(payload as ChatMessage),
			// Also the first time: loads what came between loading and listening
			onSubscribed: () => refresh(),
		}),
	);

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

// The logged-in user's direct topic, [] before the login is known
const ownDirectTopic = () => {
	const user = useSupabaseUser();
	return () => (user.value ? [directTopic(user.value.sub)] : []);
};

// The direct chats of the logged-in user, latest message first. A new
// message moves its chat to the top (or adds it, the first one from someone)
export const useDirectChats = async ({ lazy = true }: LoadOptions = {}) => {
	// Not "direct-…": a chat's key is `direct-${username}`, and someone may be
	// called "chats"
	const request = useFetch("/api/direct", {
		key: "chats-direct",
		lazy,
		getCachedData: staleWhileRevalidate,
	});
	const { data: chats, refresh } = request;

	// SUBSCRIBED again means the connection was lost: load what was missed
	let seen = false;
	listenToTopics(ownDirectTopic(), () => ({
		onMessage: (payload) => {
			const list = chats.value;
			if (!list) return;
			const { partner, message } = payload as DirectBroadcast;
			const { body, username, createdAt } = message;
			// Replaced, not changed in place: useFetch data is shallow
			chats.value = [
				{ partner, lastMessage: { body, username, createdAt } },
				...list.filter((chat) => chat.partner.username !== partner.username),
			];
		},
		onSubscribed: () => {
			if (seen) refresh();
			seen = true;
		},
	}));

	await request;
	return { chats, error: request.error };
};

// The direct chat with one person and its latest messages, kept live while
// the page is open. Pass a getter, so the data is refetched when the
// username changes
export const useDirectChat = async (username: MaybeRefOrGetter<string>) => {
	const path = () => `/api/direct/${encodeURIComponent(toValue(username))}`;
	const request = useFetch<DirectChatDetail>(path, {
		key: () => `direct-${toValue(username)}`,
		lazy: true,
		getCachedData: staleWhileRevalidate,
	});
	const { data: chat, refresh } = request;

	// Adds a message once (from the POST and the broadcast), see useChat
	const add = (message: ChatMessage) => {
		const current = chat.value;
		if (!current || current.messages.some(({ id }) => id === message.id))
			return;
		chat.value = { ...current, messages: [...current.messages, message] };
	};

	// The topic carries all of the user's direct chats: only this one counts
	listenToTopics(ownDirectTopic(), () => ({
		onMessage: (payload) => {
			const { partner, message } = payload as DirectBroadcast;
			if (partner.username === chat.value?.partner.username) add(message);
		},
		// Also the first time: loads what came between loading and listening
		onSubscribed: () => refresh(),
	}));

	await request;

	// Errors are thrown; use apiErrorMessage() to display them
	const send = async (body: string) => {
		const message = await $fetch<ChatMessage>(`${path()}/messages`, {
			method: "POST",
			body: { body },
		});
		add(message);
	};

	return { chat, error: request.error, send };
};
