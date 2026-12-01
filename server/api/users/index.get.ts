// GET /api/users?search=… → up to 20 users whose username contains the
// search (UserResult[]), each with the friendship from the logged-in user's
// side. The user is never in their own results. Only for logged-in users

const LIMIT = 20;

export default defineEventHandler(async (event): Promise<UserResult[]> => {
	const user = await requireUser(event);
	const { search } = getQuery(event);

	// Usernames only contain letters (with their accents and vowel signs:
	// \p{M}), numbers and _ . - (USERNAME_PATTERN), so everything else is
	// dropped (also the wildcards % and *). "_" is a wildcard in ilike, so it
	// is escaped
	const term = (typeof search === "string" ? search : "")
		.normalize("NFC")
		.trim()
		.replace(/[^\p{L}\p{M}\p{N}_.-]/gu, "")
		.replaceAll("_", "\\_");
	if (term.replaceAll("\\", "").length < USER_SEARCH_MIN) return [];

	const { data: users, error } = await supabase
		.from("profiles")
		.select("id, username, photo_path")
		.ilike("username", `%${term}%`)
		.neq("id", user.sub)
		.order("username")
		.limit(LIMIT);

	if (error) throw dbError(error);
	if (!users.length) return [];

	// The logged-in user's friendships with these people, in one query
	const ids = users.map((other) => other.id);
	const { data: rows, error: rowsError } = await supabase
		.from("friendships")
		.select("id, requester_id, addressee_id, status")
		.or(
			`and(requester_id.eq.${user.sub},addressee_id.in.(${ids})),and(addressee_id.eq.${user.sub},requester_id.in.(${ids}))`,
		);

	if (rowsError) throw dbError(rowsError);

	return users.map((other) => ({
		...toUserSummary(other),
		friendship: friendshipStatus(
			rows.find(
				(row) => row.requester_id === other.id || row.addressee_id === other.id,
			),
			user.sub,
		),
	}));
});
