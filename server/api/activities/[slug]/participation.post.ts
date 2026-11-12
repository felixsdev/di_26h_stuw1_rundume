// POST /api/activities/:slug/participation → the logged-in user joins the
// activity, or asks to join when the owner accepts each request
// Response: 201, { status: "accepted" | "pending" }

export default defineEventHandler(async (event) => {
	const user = await requireUser(event);
	const activityId = await requireActivityId(event);

	// Database function (Supabase project): checks owner, duplicate and free
	// spots while the activity row is locked, so two people can't take the
	// last spot at once
	const { data: status, error } = await supabase.rpc("join_activity", {
		p_activity_id: activityId,
		p_user_id: user.sub,
	});

	if (error) throw participationDbError(error);

	setResponseStatus(event, 201);
	return { status: status as "accepted" | "pending" };
});
