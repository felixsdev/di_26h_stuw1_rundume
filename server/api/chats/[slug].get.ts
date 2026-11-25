// GET /api/chats/:slug → the chat of an activity with its latest messages,
// oldest first. Only for people going (requireChatMember).
// New messages then come in live over Realtime (useChat)

// Older ones are not loaded
const MESSAGES_LIMIT = 200;

export default defineEventHandler(async (event): Promise<ChatDetail> => {
	const { user, activity } = await requireChatMember(event);

	// Independent of each other, so both run at the same time
	const [messages, profile] = await Promise.all([
		supabase
			.from("chat_messages")
			.select(CHAT_MESSAGE_COLUMNS)
			.eq("activity_id", activity.id)
			.order("created_at", { ascending: false })
			.limit(MESSAGES_LIMIT),
		supabase.from("profiles").select("username").eq("id", user.sub).single(),
	]);
	if (messages.error) throw dbError(messages.error);
	if (profile.error) throw dbError(profile.error);

	const { starts_at, ends_at, ...rest } = activity;
	return {
		activity: rest,
		me: profile.data.username,
		// Loaded newest first (for the limit), shown oldest first
		messages: messages.data.reverse().map(toChatMessage),
	};
});
