// GET /api/groups/:slug/messages → the group's latest messages, oldest
// first, and when the user joined. Only for members (requireGroupMember).
// New messages then come in live over Realtime (useGroupChat)

export default defineEventHandler(async (event): Promise<GroupChatDetail> => {
	const { user, group, member } = await requireGroupMember(event);

	// ?after: only newer messages, oldest first (catching up, useChat).
	// Else the latest, newest first for the limit
	const after = messagesAfter(event);
	const query = supabase
		.from("group_messages")
		.select(CHAT_MESSAGE_COLUMNS)
		.eq("group_id", group.id);

	// Independent of each other, so both run at the same time
	const [messages, me] = await Promise.all([
		(after
			? query.gt("created_at", after).order("created_at", { ascending: true })
			: query.order("created_at", { ascending: false })
		).limit(CHAT_MESSAGES_LIMIT),
		ownUsername(user.sub),
	]);
	if (messages.error) throw dbError(messages.error);

	return {
		groupId: group.id,
		me,
		joinedAt: member.created_at,
		isOwner: group.owner_id === user.sub,
		// Shown oldest first (the latest were loaded newest first)
		messages: (after ? messages.data : messages.data.reverse()).map(
			toChatMessage,
		),
	};
});
