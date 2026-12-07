// GET /api/direct/:username → the direct chat with that person and its
// latest messages, oldest first (no messages before the first one is sent).
// New messages then come in live over Realtime (useDirectChat)

export default defineEventHandler(async (event): Promise<DirectChatDetail> => {
	const { user, partner, chatId } = await requireDirectPartner(event);

	// ?after: only newer messages, oldest first (catching up, useChat).
	// Else the latest, newest first for the limit
	const after = messagesAfter(event);
	const query = (id: string) => {
		const messages = supabase
			.from("direct_messages")
			.select(CHAT_MESSAGE_COLUMNS)
			.eq("chat_id", id);
		return (
			after
				? messages
						.gt("created_at", after)
						.order("created_at", { ascending: true })
				: messages.order("created_at", { ascending: false })
		).limit(CHAT_MESSAGES_LIMIT);
	};

	// Independent of each other, so both run at the same time
	const [messages, me] = await Promise.all([
		chatId ? query(chatId) : { data: [], error: null },
		ownUsername(user.sub),
	]);
	if (messages.error) throw dbError(messages.error);

	return {
		partner: { username: partner.username, photo: partner.photo },
		me,
		// Shown oldest first (the latest were loaded newest first)
		messages: (after ? messages.data : messages.data.reverse()).map(
			toChatMessage,
		),
	};
});
