// GET /api/calendar → activities the logged-in user takes part in: the ones
// they created (the creator is a participant too), joined, or asked to join.
// Without query: the ones that haven't started, soonest first.
// ?past=1: the ones that have started, latest first, CALENDAR_PAGE at a
// time; &before=<starts_at of the last one shown> for the next page
// Docs: https://postgrest.org/en/stable/references/api/resource_embedding.html (ordering by an embedded to-one column)

export default defineEventHandler(async (event): Promise<ActivitySummary[]> => {
	const user = await requireUser(event);
	const query = getQuery(event);
	const past = query.past === "1";
	// A cursor that isn't a date counts as none (the first page)
	const before =
		typeof query.before === "string" && !Number.isNaN(Date.parse(query.before))
			? new Date(query.before).toISOString()
			: null;
	const now = new Date().toISOString();

	// Secret key: skips RLS, so only read rows of the logged-in user here.
	// !inner: the start filter on the activity drops the participant row
	let request = supabase
		.from("activity_participants")
		.select(
			"activities!inner(id, name, slug, user_id, max_participants, starts_at, ends_at, photo_path, thumb_path, icon, activity_participants(count))",
		)
		.eq("user_id", user.sub)
		.in("status", ["accepted", "pending"])
		.eq("activities.activity_participants.status", "accepted");
	// Started = starts_at <= now, like isOver. Next pages: strictly before
	// the cursor. Two activities with the very same start on either side of
	// a page break would lose one; starts are to the minute and the list is
	// one person's, so that is accepted
	if (past) {
		request = (
			before && before < now
				? request.lt("activities.starts_at", before)
				: request.lte("activities.starts_at", now)
		)
			.order("activities(starts_at)", { ascending: false })
			.limit(CALENDAR_PAGE);
	} else {
		request = request
			.gt("activities.starts_at", now)
			.order("activities(starts_at)", { ascending: true });
	}

	const { data, error } = await request;
	if (error) throw dbError(error);

	// Each participant row points to exactly one activity (many-to-one)
	return withParticipation(
		data.map((row) => row.activities),
		user.sub,
	);
});
