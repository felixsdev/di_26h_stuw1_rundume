// GET /api/direct → the direct chats of the logged-in user, latest message
// first. A chat only exists once it has a message. Chats with someone blocked
// (either way, server/utils/blocks.ts) are left out

export default defineEventHandler(
	async (event): Promise<DirectChatSummary[]> => {
		const user = await requireUser(event);

		// Secret key: skips RLS, so only read rows of the logged-in user here.
		// user.sub comes from the verified login, so it is safe in the filter.
		// With each chat only its latest message (order and limit apply to the
		// messages of each chat, not to the whole list)
		const [{ data, error }, blocked] = await Promise.all([
			supabase
				.from("direct_chats")
				.select(
					"user_a, user_b, a:profiles!direct_chats_user_a_fkey(username, photo_path), b:profiles!direct_chats_user_b_fkey(username, photo_path), direct_messages(body, created_at, profiles(username))",
				)
				.or(`user_a.eq.${user.sub},user_b.eq.${user.sub}`)
				.order("created_at", {
					referencedTable: "direct_messages",
					ascending: false,
				})
				.limit(1, { referencedTable: "direct_messages" }),
			// Chats with someone blocked (either way) aren't listed
			blockedIds(user.sub),
		]);

		if (error) throw dbError(error);

		const chats: DirectChatSummary[] = [];
		for (const chat of data) {
			const [message] = chat.direct_messages;
			if (!message) continue;
			const otherId = chat.user_a === user.sub ? chat.user_b : chat.user_a;
			if (blocked.has(otherId)) continue;
			const other = chat.user_a === user.sub ? chat.b : chat.a;
			chats.push({
				partner: toUserSummary(other),
				lastMessage: {
					body: message.body,
					username: message.profiles.username,
					createdAt: message.created_at,
				},
			});
		}

		return chats.sort(
			(a, b) =>
				Date.parse(b.lastMessage.createdAt) -
				Date.parse(a.lastMessage.createdAt),
		);
	},
);
