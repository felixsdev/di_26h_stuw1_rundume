// DELETE /api/activities/:slug/photo → remove the photo of an activity the
// logged-in user owns (gray placeholder again). Like PATCH, not once it has
// started
// Response: 204, no body

export default defineEventHandler(async (event) => {
	// Messages in the request's language (server/utils/translate.ts)
	const t = await serverT(event);
	const user = await requireUser(event);
	const activity = await requireOwnActivity(event, user.sub);
	assertNotStarted(activity.starts_at, t);

	await setPhoto(
		"activities",
		activity.id,
		`activities/${activity.id}`,
		null,
		activity.photo_path,
	);
	return null;
});
