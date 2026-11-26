// GET /api/direct → the direct chats of the logged-in user, latest message
// first. A chat only exists once it has a message

export default defineEventHandler(
	async (event): Promise<DirectChatSummary[]> => {
		const user = await requireUser(event);

		// Secret key: skips RLS, so only read rows of the logged-in user here.
		// user.sub comes from the verified login, so it is safe in the filter
		const { data, error } = await supabase
			.from("direct_chats")
			.select(
				"id, user_a, a:profiles!direct_chats_user_a_fkey(username, photo_path), b:profiles!direct_chats_user_b_fkey(username, photo_path)",
			)
			.or(`user_a.eq.${user.sub},user_b.eq.${user.sub}`);

		if (error) throw dbError(error);

		// The latest message of each chat. One small query per chat, at the same
		// time (like GET /api/chats)
		const latest = await Promise.all(
			data.map((chat) =>
				supabase
					.from("direct_messages")
					.select("body, created_at, profiles(username)")
					.eq("chat_id", chat.id)
					.order("created_at", { ascending: false })
					.limit(1)
					.maybeSingle(),
			),
		);

		const chats: DirectChatSummary[] = [];
		data.forEach((chat, i) => {
			const { data: message, error: messageError } = latest[i]!;
			if (messageError) throw dbError(messageError);
			if (!message) return;
			const other = chat.user_a === user.sub ? chat.b : chat.a;
			chats.push({
				partner: {
					username: other.username,
					photo: photoUrl(other.photo_path),
				},
				lastMessage: {
					body: message.body,
					username: message.profiles.username,
					createdAt: message.created_at,
				},
			});
		});

		return chats.sort(
			(a, b) =>
				Date.parse(b.lastMessage.createdAt) -
				Date.parse(a.lastMessage.createdAt),
		);
	},
);
