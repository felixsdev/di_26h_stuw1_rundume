// PATCH /api/activities/:slug → update an activity the logged-in user owns
// Body: { name, description, mood_energy, mood_social, mood_adventure, max_participants, requires_approval, starts_at, ends_at, lat, lng, categoryIds, icon, groupSlug, membersOnly } (at least one category)
// groupSlug: a group the user is in, or null (no group). Making it
// members-only removes who joined or asked but isn't in the group (in
// update_activity, Supabase project; the form warns first)
// An activity has a photo or an icon: setting the icon removes the photo
// The checks live in server/utils/validateActivity.ts (shared with POST)
// The slug stays the same so existing links keep working
// Response: 204, no body

export default defineEventHandler(async (event) => {
	// Messages in the request's language (server/utils/translate.ts)
	const t = await serverT(event);
	const user = await requireUser(event);
	// Before the body check, so a non-owner gets a 403 and never a 400
	const activity = await requireOwnActivity(event, user.sub);
	// Also before the body check: a started activity gets a 409, not a 400
	// about its (now past) start. The database checks again
	assertNotStarted(activity.starts_at, t);
	const values = validateActivity(await readBody(event), t);
	// Moved into (or kept in) a group: only members may post there
	const group = values.groupSlug
		? await requireMemberGroup(values.groupSlug, user.sub, t)
		: null;

	// Database function (Supabase project): updates the row and replaces the
	// category links in one transaction, so a failure changes nothing
	const { error } = await supabase.rpc("update_activity", {
		p_id: activity.id,
		...activityParams(values),
		p_group_id: group?.id,
	});

	if (error) throw rpcError(error, t);

	// The cover icon isn't part of update_activity. With an icon the photo goes
	// (its file after the row has changed, removePhoto never throws)
	const { error: iconError } = await supabase
		.from("activities")
		.update(
			values.icon
				? { icon: values.icon, photo_path: null, thumb_path: null }
				: { icon: null },
		)
		.eq("id", activity.id);
	if (iconError) throw dbError(iconError);
	if (values.icon) await removePhoto(activity.photo_path, activity.thumb_path);

	return null;
});
