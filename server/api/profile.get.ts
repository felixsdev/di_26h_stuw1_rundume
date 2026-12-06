// GET /api/profile → profile of the logged-in user

export default defineEventHandler(async (event): Promise<Profile> => {
	// The secret key skips RLS, so only ever read the logged-in user's own row
	const user = await requireUser(event);

	const { data, error } = await supabase
		.from("profiles")
		.select(PROFILE_COLUMNS)
		.eq("id", user.sub)
		.maybeSingle();

	if (error) throw dbError(error);
	if (!data) throw await apiError(event, 404, "errors.profileNotFound");

	return toProfile(data);
});
