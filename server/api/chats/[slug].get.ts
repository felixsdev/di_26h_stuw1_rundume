// GET /api/chats/:slug → the chat of an activity with its latest messages,
// oldest first, and when the user joined. Only for people going (requireChatMember).
// New messages then come in live over Realtime (useChat)

export default defineEventHandler(async (event): Promise<ChatDetail> => {
	const { user, activity, joinedAt } = await requireChatMember(event);

	// ?after: only newer messages, oldest first (catching up, useChat).
	// Else the latest, newest first for the limit
	const after = messagesAfter(event);
	const query = supabase
		.from("chat_messages")
		.select(CHAT_MESSAGE_COLUMNS)
		.eq("activity_id", activity.id);

	// Independent of each other, so both run at the same time
	const [messages, me] = await Promise.all([
		(after
			? query.gt("created_at", after).order("created_at", { ascending: true })
			: query.order("created_at", { ascending: false })
		).limit(CHAT_MESSAGES_LIMIT),
		ownUsername(user.sub),
	]);
	if (messages.error) throw dbError(messages.error);

	const { starts_at, ends_at, lat, lng, user_id, ...rest } = activity;
	return {
		activity: {
			...rest,
			startsAt: starts_at,
			endsAt: ends_at,
			point: lat !== null && lng !== null ? { lat, lng } : null,
		},
		me,
		joinedAt,
		isOwner: user_id === user.sub,
		// Shown oldest first (the latest were loaded newest first)
		messages: (after ? messages.data : messages.data.reverse()).map(
			toChatMessage,
		),
	};
});
