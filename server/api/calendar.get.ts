// GET /api/calendar → activities of the logged-in user: the ones they created,
// joined, or asked to join (newest first)

const COLUMNS = "id, name, slug, user_id, max_participants, created_at";

export default defineEventHandler(async (event): Promise<ActivitySummary[]> => {
	const user = await requireUser(event);

	// Secret key: skips RLS, so only read rows of the logged-in user here.
	// Independent of each other, so both run at the same time
	const [created, joined] = await Promise.all([
		supabase.from("activities").select(COLUMNS).eq("user_id", user.sub),
		supabase
			.from("activity_participants")
			.select(`activities(${COLUMNS})`)
			.eq("user_id", user.sub)
			.in("status", ["accepted", "pending"]),
	]);

	if (created.error) throw dbError(created.error);
	if (joined.error) throw dbError(joined.error);

	// Each participant row points to exactly one activity (many-to-one)
	const rows = [...created.data, ...joined.data.map((row) => row.activities)];
	rows.sort((a, b) => b.created_at.localeCompare(a.created_at));

	return withParticipation(rows, user.sub);
});
