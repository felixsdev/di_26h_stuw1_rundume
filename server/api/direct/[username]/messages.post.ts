// POST /api/direct/:username/messages → sends a direct message to that
// person. The first one starts the chat (one per pair of users).
// Body: { body }. Response: 201, the ChatMessage.
// Saved first, then broadcast over Realtime on both people's private direct
// topic (directTopic), each with the other person as partner, so the chat
// and the Chats list update right away, also in the sender's other tabs.
// Who may listen is checked by the policy on realtime.messages (Supabase project)
// Docs: https://supabase.com/docs/guides/realtime/broadcast

export default defineEventHandler(async (event): Promise<ChatMessage> => {
	const { user, partner, pair, chatId } = await requireDirectPartner(event);
	const body = validateChatMessage(await readBody(event));

	// The pair's chat, created with the first message. Upsert: two first
	// messages at the same time end up in the same chat
	let id = chatId;
	if (!id) {
		const { data: chat, error } = await supabase
			.from("direct_chats")
			.upsert(pair, { onConflict: "user_a,user_b" })
			.select("id")
			.single();
		if (error) throw dbError(error);
		id = chat.id;
	}

	const { data, error } = await supabase
		.from("direct_messages")
		.insert({ chat_id: id, user_id: user.sub, body })
		.select(CHAT_MESSAGE_COLUMNS)
		.single();

	if (error) throw dbError(error);
	const message = toChatMessage(data);

	// Over REST, without subscribing. A failed broadcast is only logged: the
	// message is saved, the other one sees it when they open the chat again
	const sends: [string, DirectBroadcast][] = [
		[
			directTopic(partner.id),
			{
				partner: { username: message.username, photo: message.photo },
				message,
			},
		],
		[
			directTopic(user.sub),
			{
				partner: { username: partner.username, photo: partner.photo },
				message,
			},
		],
	];
	await Promise.all(
		sends.map(async ([topic, payload]) => {
			const channel = supabase.channel(topic, { config: { private: true } });
			try {
				const sent = await channel.httpSend("message", payload);
				if (!sent.success) console.error("Direct broadcast failed", sent);
			} catch (broadcastError) {
				console.error(broadcastError);
			} finally {
				await supabase.removeChannel(channel);
			}
		}),
	);

	setResponseStatus(event, 201);
	return message;
});
