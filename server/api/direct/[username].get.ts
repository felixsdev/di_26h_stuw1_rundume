// GET /api/direct/:username → the direct chat with that person and its
// latest messages, oldest first (no messages before the first one is sent).
// New messages then come in live over Realtime (useDirectChat)

export default defineEventHandler(async (event): Promise<DirectChatDetail> => {
	const { user, partner, chatId } = await requireDirectPartner(event);

	// Independent of each other, so both run at the same time
	const [messages, profile] = await Promise.all([
		chatId
			? supabase
					.from("direct_messages")
					.select(CHAT_MESSAGE_COLUMNS)
					.eq("chat_id", chatId)
					.order("created_at", { ascending: false })
					.limit(CHAT_MESSAGES_LIMIT)
			: { data: [], error: null },
		supabase.from("profiles").select("username").eq("id", user.sub).single(),
	]);
	if (messages.error) throw dbError(messages.error);
	if (profile.error) throw dbError(profile.error);

	return {
		partner: { username: partner.username, photo: partner.photo },
		me: profile.data.username,
		// Loaded newest first (for the limit), shown oldest first
		messages: messages.data.reverse().map(toChatMessage),
	};
});
