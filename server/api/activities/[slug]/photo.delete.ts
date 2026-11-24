// DELETE /api/activities/:slug/photo → remove the photo of an activity the
// logged-in user owns (gray placeholder again). Like PATCH, not once it has
// started
// Response: 204, no body

export default defineEventHandler(async (event) => {
	const user = await requireUser(event);
	const activity = await requireOwnActivity(event, user.sub);
	assertNotStarted(activity.starts_at);

	await setPhoto(
		"activities",
		activity.id,
		`activities/${activity.id}`,
		null,
		activity.photo_path,
	);
	return null;
});
