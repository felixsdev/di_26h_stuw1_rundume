// POST /api/activities/:slug/participation → the logged-in user joins the
// activity, or asks to join when the owner accepts each request
// Body (optional): { message } for the owner, only kept with a request
// Response: 201, { status: "accepted" | "pending" }

export default defineEventHandler(async (event) => {
	// Messages in the request's language (server/utils/translate.ts)
	const t = await serverT(event);
	const user = await requireUser(event);
	const activity = await requireActivity(event);
	// Members-only: like on its page, it doesn't exist for anyone else
	if (!canSeeActivity(activity, await memberGroupIds(user.sub))) {
		throw await apiError(event, 404, "errors.activityNotFound");
	}
	// For a clear message. join_activity checks again with the row locked
	assertNotStarted(activity.starts_at, t);
	const message = validateMessage(await readBody(event), t);

	// Database function (Supabase project): checks owner, duplicate and free
	// spots while the activity row is locked, so two people can't take the
	// last spot at once. Drops the message when joining right away
	const { data: status, error } = await supabase.rpc("join_activity", {
		p_activity_id: activity.id,
		p_user_id: user.sub,
		p_message: message ?? undefined,
	});

	if (error) throw rpcError(error, t);
	// join_activity returns text: anything else means the function changed
	if (status !== "accepted" && status !== "pending") {
		throw dbError({ message: `join_activity returned ${status}` });
	}

	setResponseStatus(event, 201);
	return { status };
});
