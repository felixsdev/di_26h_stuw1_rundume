// GET /api/profile → profile of the logged-in user

export default defineEventHandler(async (event): Promise<Profile> => {
	// The secret key skips RLS, so only ever read the logged-in user's own row
	const user = await requireUser(event);

	const { data, error } = await supabase
		.from("profiles")
		.select(
			"username, likes, like_icons, bio, birth_date, location, instagram_url, facebook_url, photo_path",
		)
		.eq("id", user.sub)
		.maybeSingle();

	if (error) throw dbError(error);
	if (!data) throw createError({ status: 404, message: "Profile not found." });

	const { photo_path, ...profile } = data;
	return { ...profile, photo: photoUrl(photo_path) };
});
