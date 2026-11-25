// PATCH /api/activities/:slug → update an activity the logged-in user owns
// Body: { name, description, mood_energy, mood_social, mood_adventure, max_participants, requires_approval, starts_at, ends_at, lat, lng, categoryIds, icon } (at least one category)
// An activity has a photo or an icon: setting the icon removes the photo
// The checks live in server/utils/validateActivity.ts (shared with POST)
// The slug stays the same so existing links keep working
// Response: 204, no body

export default defineEventHandler(async (event) => {
	const user = await requireUser(event);
	// Before the body check, so a non-owner gets a 403 and never a 400
	const activity = await requireOwnActivity(event, user.sub);
	// Also before the body check: a started activity gets a 409, not a 400
	// about its (now past) start. The database checks again
	assertNotStarted(activity.starts_at);
	const values = validateActivity(await readBody(event));

	// Database function (Supabase project): updates the row and replaces the
	// category links in one transaction, so a failure changes nothing
	const { error } = await supabase.rpc("update_activity", {
		p_id: activity.id,
		...activityParams(values),
	});

	if (error) throw rpcError(error);

	// The cover icon isn't part of update_activity. With an icon the photo goes
	// (its file after the row has changed, removePhoto never throws)
	const { error: iconError } = await supabase
		.from("activities")
		.update(
			values.icon ? { icon: values.icon, photo_path: null } : { icon: null },
		)
		.eq("id", activity.id);
	if (iconError) throw dbError(iconError);
	if (values.icon) await removePhoto(activity.photo_path);

	return null;
});
