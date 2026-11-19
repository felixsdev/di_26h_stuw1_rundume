// DELETE /api/activities/:slug/participants/:id → the owner removes someone
// who joined. :id is the row id from `participants` in GET /api/activities/:slug.
// The owner's own row can't be removed, the creator always takes part
// Response: 204, no body

export default defineEventHandler(async (event) => {
	const user = await requireUser(event);
	const activity = await requireOwnActivity(event, user.sub);
	assertNotStarted(activity.starts_at);
	// The router only matches this route with an id
	const id = getRouterParam(event, "id")!;

	// Secret key: skips RLS. The activity_id filter makes sure the row belongs
	// to the activity the user owns (checked above)
	const { data, error } = await supabase
		.from("activity_participants")
		.delete()
		.eq("id", id)
		.eq("activity_id", activity.id)
		.eq("status", "accepted")
		.neq("user_id", user.sub)
		.select("id");

	// 22P02: the id is not a valid uuid
	if (error?.code === "22P02") {
		throw createError({ status: 404, message: "Participant not found" });
	}
	if (error) throw dbError(error);
	if (data.length === 0) {
		throw createError({ status: 404, message: "Participant not found" });
	}

	return null;
});
