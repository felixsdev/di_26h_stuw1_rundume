// DELETE /api/activities/:slug → delete an activity the logged-in user owns
// Its category links go with it (on delete cascade on
// activities_has_categories.activity_id, Supabase project)
// Response: 204, no body

export default defineEventHandler(async (event) => {
	const user = await requireUser(event);
	const activity = await requireOwnActivity(event, user.sub);

	const { error } = await supabase
		.from("activities")
		.delete()
		.eq("id", activity.id);

	if (error) throw dbError(error);

	return null;
});
