// GET /api/groups/:slug/messages → the group's latest messages, oldest
// first, and when the user joined. Only for members (requireGroupMember).
// New messages then come in live over Realtime (useGroupChat)

export default defineEventHandler(async (event): Promise<GroupChatDetail> => {
	const { user, group, member } = await requireGroupMember(event);

	// Independent of each other, so both run at the same time
	const [messages, profile] = await Promise.all([
		supabase
			.from("group_messages")
			.select(CHAT_MESSAGE_COLUMNS)
			.eq("group_id", group.id)
			.order("created_at", { ascending: false })
			.limit(CHAT_MESSAGES_LIMIT),
		supabase.from("profiles").select("username").eq("id", user.sub).single(),
	]);
	if (messages.error) throw dbError(messages.error);
	if (profile.error) throw dbError(profile.error);

	return {
		groupId: group.id,
		me: profile.data.username,
		joinedAt: member.created_at,
		isOwner: group.owner_id === user.sub,
		// Loaded newest first (for the limit), shown oldest first
		messages: messages.data.reverse().map(toChatMessage),
	};
});
