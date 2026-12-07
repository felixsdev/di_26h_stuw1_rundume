// Wraps /api/chats, /api/direct and the group chats (/api/groups), so pages
// don't need to know the URLs, and keeps chats live: new messages come in over
// Supabase Realtime (Broadcast, private topic per activity: chatTopic, per
// group: groupTopic, and one per user for all their direct chats:
// directTopic). The only file in app/ besides useAuth.ts that
// uses the Supabase client, and only for Realtime. Reading and sending still
// go through the API; the server broadcasts each saved message.
// Who may listen is checked by the policy on realtime.messages (Supabase
// project), with the login of the session cookie.
// Docs: https://supabase.com/docs/guides/realtime/authorization
//
// Usage:
//   const { chats, error } = await useChats({ live: () => tab.value === "activities" });
//   const { chat, error, send } = await useChat(() => route.params.slug);
//   const { chats, error } = await useDirectChats({ live: () => … });
//   const { chat, error, send } = await useDirectChat(() => route.params.username);
//   const { groups, error } = await useGroupChats({ live: () => … });
//   const { chat, error, send } = await useGroupChat(() => route.params.slug);

import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";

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

// Adds a message to a loaded chat once: the sender gets its own message from
// the POST and from the broadcast. Replaced, not pushed: useFetch data is
// shallow
const appendMessage = <T extends { messages: ChatMessage[] }>(
	chat: Ref<T | undefined>,
	message: ChatMessage,
) => {
	const current = chat.value;
	if (!current || current.messages.some(({ id }) => id === message.id)) return;
	chat.value = { ...current, messages: [...current.messages, message] };
};

// Once listening (also the first time, and again after a lost connection):
// loads only what came after the newest message shown (?after=), so nothing
// between loading and listening is missed. Without messages yet the whole
// chat loads again (it's small then). Failures only show in the console:
// the chat still updates live, and fully on the next load
const catchUp = async <T extends { messages: ChatMessage[] }>(
	chat: Ref<T | undefined>,
	url: string,
	refresh: () => unknown,
) => {
	const newest = chat.value?.messages.at(-1);
	if (!chat.value) return;
	if (!newest) return refresh();
	try {
		const { messages } = await $fetch<{ messages: ChatMessage[] }>(url, {
			query: { after: newest.createdAt },
		});
		for (const message of messages) appendMessage(chat, message);
	} catch (error) {
		console.error(error);
	}
};

// Keeps a list of chats (activities or groups, by id) live: a new message
// moves its entry to the top with that message. Entries listened to before:
// SUBSCRIBED again means the connection was lost, so the list loads what was
// missed. Not on the first one, the list is fresh
const listenToList = <
	T extends { id: string; lastMessage: LastMessage | null },
>(
	list: Ref<T[] | undefined>,
	topicOf: (id: string) => string,
	refresh: () => unknown,
	live: () => boolean,
) => {
	const seen = new Set<string>();
	listenToTopics(
		() => (live() ? (list.value?.map(({ id }) => topicOf(id)) ?? []) : []),
		(topic) => ({
			onMessage: (payload) => {
				const current = list.value;
				const entry = current?.find(({ id }) => topicOf(id) === topic);
				if (!current || !entry) return;
				const { body, username, createdAt } = payload as ChatMessage;
				// Replaced, not changed in place: useFetch data is shallow
				list.value = [
					{ ...entry, lastMessage: { body, username, createdAt } },
					...current.filter((other) => other !== entry),
				];
			},
			onSubscribed: () => {
				if (seen.has(topic)) refresh();
				seen.add(topic);
			},
		}),
	);
	// The joins after it count as first ones again (no refresh each)
	whenLiveAgain(live, () => {
		seen.clear();
		refresh();
	});
};

// A list that didn't listen for a while (its tab was hidden) missed what came
// meanwhile: load it again once it listens again. Call it before any await,
// like listenToTopics
const whenLiveAgain = (live: () => boolean, refresh: () => unknown) => {
	if (!import.meta.client) return;
	watch(live, (now, before) => {
		if (now && before === false) refresh();
	});
};

// Lists that keep a channel per entry (useChats, useGroupChats) or the
// user's direct topic: only while live() is true, e.g. while their tab is
// the one shown, so a page with tabs doesn't open channels for hidden ones
type ListOptions = LoadOptions & { live?: () => boolean };

// The chats of the logged-in user, latest message first. A new message moves
// its chat to the top with that message
export const useChats = async ({
	lazy = true,
	live = () => true,
}: ListOptions = {}) => {
	const request = useFetch(dataKeys.chats.url, {
		key: dataKeys.chats.key,
		lazy,
		getCachedData: staleWhileRevalidate,
	});
	const { data: chats, refresh } = request;
	listenToList(chats, chatTopic, refresh, live);

	await request;
	return { chats, error: request.error };
};

// One chat with its latest messages, kept live while the page is open.
// Pass a getter, so the data is refetched when the slug changes
export const useChat = async (slug: MaybeRefOrGetter<string>) => {
	const request = useFetch<ChatDetail>(() => dataKeys.chat(toValue(slug)).url, {
		key: () => dataKeys.chat(toValue(slug)).key,
		lazy: true,
		getCachedData: staleWhileRevalidate,
	});
	const { data: chat, refresh } = request;

	listenToTopics(
		() => (chat.value ? [chatTopic(chat.value.activity.id)] : []),
		() => ({
			onMessage: (payload) => appendMessage(chat, payload as ChatMessage),
			// Also the first time: what came between loading and listening
			onSubscribed: () =>
				catchUp(chat, dataKeys.chat(toValue(slug)).url, refresh),
		}),
	);

	await request;

	// Errors are thrown; use apiErrorMessage() to display them
	const send = async (body: string) => {
		const message = await $fetch<ChatMessage>(
			`/api/chats/${toValue(slug)}/messages`,
			{ method: "POST", body: { body } },
		);
		appendMessage(chat, message);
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
export const useDirectChats = async ({
	lazy = true,
	live = () => true,
}: ListOptions = {}) => {
	const request = useFetch(dataKeys.directChats.url, {
		key: dataKeys.directChats.key,
		lazy,
		getCachedData: staleWhileRevalidate,
	});
	const { data: chats, refresh } = request;

	// SUBSCRIBED again means the connection was lost: load what was missed
	let seen = false;
	const topics = ownDirectTopic();
	listenToTopics(
		() => (live() ? topics() : []),
		() => ({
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
		}),
	);
	whenLiveAgain(live, () => {
		seen = false;
		refresh();
	});

	await request;
	return { chats, error: request.error };
};

// The direct chat with one person and its latest messages, kept live while
// the page is open. Pass a getter, so the data is refetched when the
// username changes
export const useDirectChat = async (username: MaybeRefOrGetter<string>) => {
	const path = () => dataKeys.directChat(toValue(username)).url;
	const request = useFetch<DirectChatDetail>(path, {
		key: () => dataKeys.directChat(toValue(username)).key,
		lazy: true,
		getCachedData: staleWhileRevalidate,
	});
	const { data: chat, refresh } = request;

	// The topic carries all of the user's direct chats: only this one counts
	listenToTopics(ownDirectTopic(), () => ({
		onMessage: (payload) => {
			const { partner, message } = payload as DirectBroadcast;
			if (partner.username === chat.value?.partner.username)
				appendMessage(chat, message);
		},
		// Also the first time: what came between loading and listening
		onSubscribed: () => catchUp(chat, path(), refresh),
	}));

	await request;

	// Errors are thrown; use apiErrorMessage() to display them
	const send = async (body: string) => {
		const message = await $fetch<ChatMessage>(`${path()}/messages`, {
			method: "POST",
			body: { body },
		});
		appendMessage(chat, message);
	};

	return { chat, error: request.error, send };
};

// The groups of the logged-in user, latest message first. A new message
// moves its group to the top with that message
export const useGroupChats = async ({
	lazy = true,
	live = () => true,
}: ListOptions = {}) => {
	const request = useFetch(dataKeys.groupChats.url, {
		key: dataKeys.groupChats.key,
		lazy,
		getCachedData: staleWhileRevalidate,
	});
	const { data: groups, refresh } = request;
	listenToList(groups, groupTopic, refresh, live);

	await request;
	return { groups, error: request.error };
};

// A group's chat with its latest messages, kept live while the page is open.
// Only for members (403 otherwise). Pass a getter, so the data is refetched
// when the slug changes
export const useGroupChat = async (slug: MaybeRefOrGetter<string>) => {
	const path = () => dataKeys.groupChat(toValue(slug)).url;
	const request = useFetch<GroupChatDetail>(path, {
		key: () => dataKeys.groupChat(toValue(slug)).key,
		lazy: true,
		getCachedData: staleWhileRevalidate,
	});
	const { data: chat, refresh } = request;

	listenToTopics(
		() => (chat.value ? [groupTopic(chat.value.groupId)] : []),
		() => ({
			onMessage: (payload) => appendMessage(chat, payload as ChatMessage),
			// Also the first time: what came between loading and listening
			onSubscribed: () => catchUp(chat, path(), refresh),
		}),
	);

	await request;

	// Errors are thrown; use apiErrorMessage() to display them
	const send = async (body: string) => {
		const message = await $fetch<ChatMessage>(path(), {
			method: "POST",
			body: { body },
		});
		appendMessage(chat, message);
	};

	return { chat, error: request.error, send };
};
