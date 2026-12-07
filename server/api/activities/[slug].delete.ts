// DELETE /api/activities/:slug → delete an activity the logged-in user owns
// Its category links go with it (on delete cascade on
// activities_has_categories.activity_id, Supabase project), its photo is
// removed from R2 afterwards
// Response: 204, no body

export default defineEventHandler(async (event) => {
	const user = await requireUser(event);
	const activity = await requireOwnActivity(event, user.sub);

	const { error } = await supabase
		.from("activities")
		.delete()
		.eq("id", activity.id);

	if (error) throw dbError(error);

	await removePhoto(activity.photo_path, activity.thumb_path);
	return null;
});
