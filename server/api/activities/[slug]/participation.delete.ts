// DELETE /api/activities/:slug/participation → the logged-in user leaves the
// activity, or takes back a request that is still pending.
// A declined request stays, so it can't simply be sent again
// Response: 204, no body

export default defineEventHandler(async (event) => {
	const user = await requireUser(event);
	const activityId = await requireActivityId(event);

	// Secret key: skips RLS, so only delete the logged-in user's own row
	const { data, error } = await supabase
		.from("activity_participants")
		.delete()
		.eq("activity_id", activityId)
		.eq("user_id", user.sub)
		.in("status", ["accepted", "pending"])
		.select("id");

	if (error) throw dbError(error);
	if (data.length === 0) {
		throw createError({
			status: 404,
			message: "You haven't joined this activity",
		});
	}

	return null;
});
