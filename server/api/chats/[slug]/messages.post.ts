// POST /api/chats/:slug/messages → sends a message to an activity's chat.
// Only for people going (requireChatMember).
// Body: { body }. Response: 201, the ChatMessage.
// Saved first, then broadcast over Realtime on the chat's private topic, so
// everyone with the chat open gets it right away. Who may listen is checked
// by the policy on realtime.messages (Supabase project)
// Docs: https://supabase.com/docs/guides/realtime/broadcast

export default defineEventHandler(async (event): Promise<ChatMessage> => {
	// Messages in the request's language (server/utils/translate.ts)
	const t = await serverT(event);
	const { user, activity } = await requireChatMember(event);
	const body = validateChatMessage(await readBody(event), t);

	const { data, error } = await supabase
		.from("chat_messages")
		.insert({ activity_id: activity.id, user_id: user.sub, body })
		.select(CHAT_MESSAGE_COLUMNS)
		.single();

	if (error) throw dbError(error);
	const message = toChatMessage(data);

	// After the response (Workers keep running for it): the sender has the
	// message from the response already, the others a moment later
	event.waitUntil(broadcast(chatTopic(activity.id), message));

	setResponseStatus(event, 201);
	return message;
});
