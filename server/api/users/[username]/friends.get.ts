// GET /api/users/:username/friends → their friends (UserSummary[]), by username.
// Only for logged-in users

export default defineEventHandler(async (event): Promise<UserSummary[]> => {
	await requireUser(event);
	// Decoded, like /api/users/:username
	const username = getRouterParam(event, "username", { decode: true })!;

	const { data: profile, error } = await supabase
		.from("profiles")
		.select("id")
		.eq("username", username)
		.maybeSingle();

	if (error) throw dbError(error);
	if (!profile) throw createError({ status: 404, message: "User not found." });

	return loadFriends(profile.id);
});
