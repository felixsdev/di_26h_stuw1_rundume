// GET /api/chats/:slug → the chat of an activity with its latest messages,
// oldest first, how many are going and when the user joined. Only for people going (requireChatMember).
// New messages then come in live over Realtime (useChat)

export default defineEventHandler(async (event): Promise<ChatDetail> => {
	const { user, activity, joinedAt } = await requireChatMember(event);

	// Independent of each other, so both run at the same time
	const [messages, profile, going] = await Promise.all([
		supabase
			.from("chat_messages")
			.select(CHAT_MESSAGE_COLUMNS)
			.eq("activity_id", activity.id)
			.order("created_at", { ascending: false })
			.limit(CHAT_MESSAGES_LIMIT),
		supabase.from("profiles").select("username").eq("id", user.sub).single(),
		// Only the number of accepted rows, no rows
		supabase
			.from("activity_participants")
			.select("id", { count: "exact", head: true })
			.eq("activity_id", activity.id)
			.eq("status", "accepted"),
	]);
	if (messages.error) throw dbError(messages.error);
	if (profile.error) throw dbError(profile.error);
	if (going.error) throw dbError(going.error);

	const { starts_at, ends_at, lat, lng, user_id, ...rest } = activity;
	return {
		activity: {
			...rest,
			startsAt: starts_at,
			endsAt: ends_at,
			participantCount: going.count ?? 0,
			point: lat !== null && lng !== null ? { lat, lng } : null,
		},
		me: profile.data.username,
		joinedAt,
		isOwner: user_id === user.sub,
		// Loaded newest first (for the limit), shown oldest first
		messages: messages.data.reverse().map(toChatMessage),
	};
});
