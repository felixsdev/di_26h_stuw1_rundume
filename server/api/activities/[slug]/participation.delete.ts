// DELETE /api/activities/:slug/participation → the logged-in user leaves the
// activity, or takes back a request that is still pending.
// A declined request stays, so it can't simply be sent again. The creator
// always takes part, so they can't leave
// Response: 204, no body

export default defineEventHandler(async (event) => {
	const user = await requireUser(event);
	const activity = await requireActivity(event);
	if (activity.user_id === user.sub) {
		throw createError({
			status: 400,
			message: "You can't leave your own activity.",
		});
	}

	// Secret key: skips RLS, so only delete the logged-in user's own row
	const { data, error } = await supabase
		.from("activity_participants")
		.delete()
		.eq("activity_id", activity.id)
		.eq("user_id", user.sub)
		.in("status", ["accepted", "pending"])
		.select("id");

	if (error) throw dbError(error);
	if (data.length === 0) {
		throw createError({
			status: 404,
			message: "You haven't joined this activity.",
		});
	}

	return null;
});
