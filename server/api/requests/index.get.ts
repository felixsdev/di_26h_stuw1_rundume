// GET /api/requests → join requests of the logged-in user.
// incoming: open requests on activities they own (oldest first, to answer in order)
// outgoing: their own requests that are pending or were declined (newest first)

const COLUMNS =
	"id, status, created_at, profiles(username), activities!inner(name, slug, user_id)";

export default defineEventHandler(async (event): Promise<Requests> => {
	const user = await requireUser(event);

	// Secret key: skips RLS, so only read rows that involve the logged-in user.
	// Independent of each other, so both run at the same time
	const [incoming, outgoing] = await Promise.all([
		supabase
			.from("activity_participants")
			.select(COLUMNS)
			// !inner above: only rows whose activity matches this filter
			.eq("activities.user_id", user.sub)
			.eq("status", "pending")
			.order("created_at", { ascending: true }),
		supabase
			.from("activity_participants")
			.select(COLUMNS)
			.eq("user_id", user.sub)
			.in("status", ["pending", "declined"])
			.order("created_at", { ascending: false }),
	]);

	if (incoming.error) throw dbError(incoming.error);
	if (outgoing.error) throw dbError(outgoing.error);

	// Each row points to exactly one profile and one activity (many-to-one).
	// The owner id was only needed for the filter, so it isn't sent
	const toRequest = (row: (typeof incoming.data)[number]): JoinRequest => ({
		id: row.id,
		username: row.profiles.username,
		status: row.status as JoinRequest["status"],
		activity: { name: row.activities.name, slug: row.activities.slug },
	});

	return {
		incoming: incoming.data.map(toRequest),
		outgoing: outgoing.data.map(toRequest),
	};
});
