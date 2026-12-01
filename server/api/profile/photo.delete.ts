// DELETE /api/profile/photo → remove the logged-in user's profile photo
// (the letter avatar shows again)
// Response: 204, no body

export default defineEventHandler(async (event) => {
	// The secret key skips RLS, so only ever change the logged-in user's own row
	const user = await requireUser(event);

	const { data, error } = await supabase
		.from("profiles")
		.select("photo_path")
		.eq("id", user.sub)
		.maybeSingle();
	if (error) throw dbError(error);
	if (!data) throw createError({ status: 404, message: "Profile not found." });

	await setPhoto(
		"profiles",
		user.sub,
		`profiles/${user.sub}`,
		null,
		data.photo_path,
	);
	return null;
});
