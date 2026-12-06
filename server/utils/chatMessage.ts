// Columns of a chat message with its author, and how it leaves the server
// (ChatMessage: the username and photo URL, no user id or photo key), and
// how a saved message reaches who has the chat open (broadcast)
// Usage:
//   .select(CHAT_MESSAGE_COLUMNS) … rows.map(toChatMessage)
//   await broadcast(chatTopic(activity.id), message);
//   const me = await ownUsername(user.sub);

export const CHAT_MESSAGE_COLUMNS =
	"id, body, created_at, profiles(username, photo_path)" as const;

export const toChatMessage = (row: {
	id: string;
	body: string;
	created_at: string;
	profiles: { username: string; photo_path: string | null };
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

// Sends a new message on a private Realtime topic, over REST without
// subscribing. Who may listen is checked by the policy on realtime.messages
// (Supabase project). Never throws: a failed broadcast is only logged, the
// message is saved and shows when the chat opens again
// Docs: https://supabase.com/docs/guides/realtime/broadcast
export const broadcast = async (topic: string, payload: unknown) => {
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
