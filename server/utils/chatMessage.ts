// Columns of a chat message with its author, and how it leaves the server
// (ChatMessage: the username and photo URL, no user id or photo key), and
// how a saved message reaches who has the chat open (broadcast)
// Usage:
//   .select(CHAT_MESSAGE_COLUMNS) … rows.map(toChatMessage)
//   const after = messagesAfter(event);
//   await broadcast(chatTopic(activity.id), message);
//   const me = await ownUsername(user.sub);
//   lastMessage: toLastMessage(message), … chats.sort(byLastMessage(fallback))

import type { H3Event } from "h3";

// ?after=<createdAt of the newest message the page has>, for catching up
// after (re)subscribing: only messages newer than that, oldest first. The
// string goes to the query as sent (it keeps the database's microseconds);
// anything that isn't a date counts as none (the latest messages)
// Usage: const after = messagesAfter(event);
export const messagesAfter = (event: H3Event) => {
	const after = getQuery(event).after;
	return typeof after === "string" && !Number.isNaN(Date.parse(after))
		? after
		: null;
};

export const CHAT_MESSAGE_COLUMNS =
	"id, body, created_at, profiles(username, photo_path, thumb_path)" as const;

export const toChatMessage = (row: {
	id: string;
	body: string;
	created_at: string;
	profiles: {
		username: string;
		photo_path: string | null;
		thumb_path: string | null;
	};
}): ChatMessage => ({
	id: row.id,
	body: row.body,
	createdAt: row.created_at,
	...toUserSummary(row.profiles),
});

// The logged-in user's username, so a chat can tell own messages apart
export const ownUsername = async (userId: string) => {
	const { data, error } = await supabase
		.from("profiles")
		.select("username")
		.eq("id", userId)
		.single();
	if (error) throw dbError(error);
	return data.username;
};

// A chat's latest message for the lists, from the row embedded with
// "…_messages(body, created_at, profiles(username))" (null without one)
export const toLastMessage = (
	row:
		| { body: string; created_at: string; profiles: { username: string } }
		| undefined,
): LastMessage | null =>
	row
		? {
				body: row.body,
				username: row.profiles.username,
				createdAt: row.created_at,
			}
		: null;

// Sorts chat lists: latest message first, those without a message after
// them, in the order of fallback
export const byLastMessage =
	<T extends { lastMessage: LastMessage | null }>(
		fallback: (a: T, b: T) => number,
	) =>
	(a: T, b: T) => {
		if (a.lastMessage && b.lastMessage)
			return (
				Date.parse(b.lastMessage.createdAt) -
				Date.parse(a.lastMessage.createdAt)
			);
		if (a.lastMessage || b.lastMessage) return a.lastMessage ? -1 : 1;
		return fallback(a, b);
	};

// Sends a new message on a private Realtime topic, over REST without
// subscribing. Who may listen is checked by the policy on realtime.messages
// (Supabase project). Never throws: a failed broadcast is only logged, the
// message is saved and shows when the chat opens again
// Docs: https://supabase.com/docs/guides/realtime/broadcast
// payload: what useChat reads on that topic (a chat or group message, or a
// direct one with its partner). Typed here, the browser can't check it
export const broadcast = async (
	topic: string,
	payload: ChatMessage | DirectBroadcast,
) => {
	const channel = supabase.channel(topic, { config: { private: true } });
	try {
		const sent = await channel.httpSend("message", payload);
		if (!sent.success) console.error("Chat broadcast failed", topic, sent);
	} catch (error) {
		console.error(error);
	} finally {
		await supabase.removeChannel(channel);
	}
};
