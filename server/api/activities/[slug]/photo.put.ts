// PUT /api/activities/:slug/photo → set the photo of an activity the
// logged-in user owns. Like PATCH, not once it has started
// Body: multipart form data with a `photo` file (JPEG, PNG or WebP, see
// server/utils/photo.ts). Replaces the old photo and the icon (an activity
// has one or the other)
// Response: { photo } (its public URL)

export default defineEventHandler(async (event) => {
	// Messages in the request's language (server/utils/translate.ts)
	const t = await serverT(event);
	const user = await requireUser(event);
	// Before reading the file, so a non-owner gets a 403 and never a 400
	const activity = await requireOwnActivity(event, user.sub);
	assertNotStarted(activity.starts_at, t);
	const photo = await readPhoto(event);

	const url = await setPhoto(
		"activities",
		activity.id,
		`activities/${activity.id}`,
		photo,
		activity.photo_path,
	);
	const { error } = await supabase
		.from("activities")
		.update({ icon: null })
		.eq("id", activity.id);
	if (error) throw dbError(error);

	return { photo: url };
});
