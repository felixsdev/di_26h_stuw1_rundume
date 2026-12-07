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
			"activities(id, slug, name, icon, photo_path, thumb_path, starts_at, ends_at, activity_participants(status), chat_messages(body, created_at, profiles(username)))",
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
				thumb_path,
				starts_at,
				ends_at,
				activity_participants,
				chat_messages: [message],
				...activity
			}) => ({
				...activity,
				startsAt: starts_at,
				photo: thumbUrl({ photo_path, thumb_path }),
				participantCount: activity_participants.filter(
					(row) => row.status === "accepted",
				).length,
				expiresAt: chatExpiresAt({ starts_at, ends_at }),
				lastMessage: toLastMessage(message),
			}),
		);

	// Chats without messages: soonest first
	return chats.sort(
		byLastMessage((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt)),
	);
});
