// GET /api/calendar → activities the logged-in user takes part in: the ones
// they created (the creator is a participant too), joined, or asked to join.
// Soonest first. The page splits them into upcoming and past (isOver)

export default defineEventHandler(async (event): Promise<ActivitySummary[]> => {
	const user = await requireUser(event);

	// Secret key: skips RLS, so only read rows of the logged-in user here
	const { data, error } = await supabase
		.from("activity_participants")
		.select(
			"activities(id, name, slug, user_id, max_participants, starts_at, ends_at, photo_path, thumb_path, icon)",
		)
		.eq("user_id", user.sub)
		.in("status", ["accepted", "pending"]);

	if (error) throw dbError(error);

	// Each participant row points to exactly one activity (many-to-one)
	const rows = data.map((row) => row.activities);
	rows.sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));

	return withParticipation(rows, user.sub);
});
