// GET /api/users?search=… → up to 20 users whose username contains the
// search (UserResult[], searchUsers), each with the friendship from the
// logged-in user's side. The user is never in their own results. Only for
// logged-in users

export default defineEventHandler(async (event): Promise<UserResult[]> => {
	const user = await requireUser(event);
	const users = await searchUsers(getQuery(event).search, user.sub);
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
