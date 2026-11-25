// POST /api/chats/:slug/messages → sends a message to an activity's chat.
// Only for people going (requireChatMember).
// Body: { body }. Response: 201, the ChatMessage.
// Saved first, then broadcast over Realtime on the chat's private topic, so
// everyone with the chat open gets it right away. Who may listen is checked
// by the policy on realtime.messages (Supabase project)
// Docs: https://supabase.com/docs/guides/realtime/broadcast

export default defineEventHandler(async (event): Promise<ChatMessage> => {
	const { user, activity } = await requireChatMember(event);
	const body = validateChatMessage(await readBody(event));

	const { data, error } = await supabase
		.from("chat_messages")
		.insert({ activity_id: activity.id, user_id: user.sub, body })
		.select(CHAT_MESSAGE_COLUMNS)
		.single();

	if (error) throw dbError(error);
	const message = toChatMessage(data);

	// Over REST, without subscribing. A failed broadcast is only logged: the
	// message is saved, the others see it when they open the chat again
	const channel = supabase.channel(chatTopic(activity.id), {
		config: { private: true },
	});
	try {
		const sent = await channel.httpSend("message", message);
		if (!sent.success) console.error("Chat broadcast failed", sent);
	} catch (broadcastError) {
		console.error(broadcastError);
	} finally {
		await supabase.removeChannel(channel);
	}

	setResponseStatus(event, 201);
	return message;
});
