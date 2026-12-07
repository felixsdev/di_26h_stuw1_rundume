// POST /api/groups/:slug/messages → sends a message to a group's chat.
// Only for members (requireGroupMember).
// Body: { body }. Response: 201, the ChatMessage.
// Saved first, then broadcast over Realtime on the group's private topic
// (groupTopic), so every member with the chat open gets it right away. Who
// may listen is checked by the policy on realtime.messages (Supabase project)
// Docs: https://supabase.com/docs/guides/realtime/broadcast

export default defineEventHandler(async (event): Promise<ChatMessage> => {
	// Messages in the request's language (server/utils/translate.ts)
	const t = await serverT(event);
	const { user, group } = await requireGroupMember(event);
	const body = validateChatMessage(await readBody(event), t);

	const { data, error } = await supabase
		.from("group_messages")
		.insert({ group_id: group.id, user_id: user.sub, body })
		.select(CHAT_MESSAGE_COLUMNS)
		.single();

	if (error) throw dbError(error);
	const message = toChatMessage(data);

	// After the response (Workers keep running for it): the sender has the
	// message from the response already, the others a moment later
	event.waitUntil(broadcast(groupTopic(group.id), message));

	setResponseStatus(event, 201);
	return message;
});
