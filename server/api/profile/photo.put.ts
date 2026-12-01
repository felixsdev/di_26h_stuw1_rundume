// PUT /api/profile/photo → set the logged-in user's profile photo
// Body: multipart form data with a `photo` file (JPEG, PNG or WebP, see
// server/utils/photo.ts). Replaces the old photo
// Response: { photo } (its public URL)

export default defineEventHandler(async (event) => {
	// The secret key skips RLS, so only ever change the logged-in user's own row
	const user = await requireUser(event);
	const photo = await readPhoto(event);

	const { data, error } = await supabase
		.from("profiles")
		.select("photo_path")
		.eq("id", user.sub)
		.maybeSingle();
	if (error) throw dbError(error);
	if (!data) throw createError({ status: 404, message: "Profile not found." });

	return {
		photo: await setPhoto(
			"profiles",
			user.sub,
			`profiles/${user.sub}`,
			photo,
			data.photo_path,
		),
	};
});
