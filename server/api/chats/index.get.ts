// GET /api/chats → the chats of the logged-in user: one per activity they
// created or joined (accepted), until it is deleted (chatExpiresAt).
// Latest message first, chats without messages after that, soonest first.
// With the start time and how many are going (accepted), for the list

export default defineEventHandler(async (event): Promise<ChatSummary[]> => {
	const user = await requireUser(event);

	// Secret key: skips RLS, so only read rows of the logged-in user here.
	// With each activity only its latest message (order and limit apply to the
	// messages of each activity, not to the whole list)
	const { data, error } = await supabase
		.from("activity_participants")
		.select(
			"activities(id, slug, name, icon, photo_path, starts_at, ends_at, activity_participants(status), chat_messages(body, created_at, profiles(username)))",
		)
		.eq("user_id", user.sub)
		.eq("status", "accepted")
		.order("created_at", {
			referencedTable: "activities.chat_messages",
			ascending: false,
		})
		.limit(1, { referencedTable: "activities.chat_messages" });

	if (error) throw dbError(error);

	// Each participant row points to exactly one activity (many-to-one)
	const chats = data
		.map((row) => row.activities)
		.filter((activity) => isChatOpen(activity))
		.map(
			({
				photo_path,
				starts_at,
				ends_at,
				activity_participants,
				chat_messages: [message],
				...activity
			}) => ({
				...activity,
				startsAt: starts_at,
				photo: photoUrl(photo_path),
				participantCount: activity_participants.filter(
					(row) => row.status === "accepted",
				).length,
				expiresAt: chatExpiresAt({ starts_at, ends_at }),
				lastMessage: message
					? {
							body: message.body,
							username: message.profiles.username,
							createdAt: message.created_at,
						}
					: null,
			}),
		);

	chats.sort((a, b) => {
		if (a.lastMessage && b.lastMessage)
			return (
				Date.parse(b.lastMessage.createdAt) -
				Date.parse(a.lastMessage.createdAt)
			);
		if (a.lastMessage || b.lastMessage) return a.lastMessage ? -1 : 1;
		return Date.parse(a.startsAt) - Date.parse(b.startsAt);
	});

	return chats;
});
