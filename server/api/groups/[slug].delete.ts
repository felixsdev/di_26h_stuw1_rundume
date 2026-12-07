// DELETE /api/groups/:slug → delete a group the logged-in user owns.
// Not while it has upcoming activities (409): they belong to their creators.
// Activities that have started stay (in the calendars of who went), just
// without the group; members-only ones stay hidden from everyone else
// (canSeeActivity). Members, messages and invites go with the group (on
// delete cascade, Supabase project), its photo is removed from R2 afterwards
// Response: 204, no body

export default defineEventHandler(async (event) => {
	const { group } = await requireGroupOwner(event);

	const { count, error: countError } = await supabase
		.from("activities")
		.select("id", { count: "exact", head: true })
		.eq("group_id", group.id)
		.gt("starts_at", new Date().toISOString());
	if (countError) throw dbError(countError);
	if (count) {
		throw await apiError(event, 409, "group.deleteBlocked");
	}

	// The started ones out of the group first, so the cascade can't take them
	const { error: detachError } = await supabase
		.from("activities")
		.update({ group_id: null })
		.eq("group_id", group.id);
	if (detachError) throw dbError(detachError);

	const { error } = await supabase.from("groups").delete().eq("id", group.id);
	if (error) throw dbError(error);

	await removePhoto(group.photo_path, group.thumb_path);
	return null;
});
