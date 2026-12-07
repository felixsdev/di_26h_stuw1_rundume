// GET /api/blocks → the people the logged-in user blocked (UserSummary[], by
// username), for /settings/blocked. Not who blocked them

export default defineEventHandler(async (event): Promise<UserSummary[]> => {
	const user = await requireUser(event);

	const { data, error } = await supabase
		.from("blocks")
		.select("profiles!blocks_blocked_id_fkey(username, photo_path, thumb_path)")
		.eq("blocker_id", user.sub);
	if (error) throw dbError(error);

	// Each block points to exactly one profile (many-to-one)
	return data
		.map((row) => toUserSummary(row.profiles))
		.sort((a, b) => a.username.localeCompare(b.username));
});
