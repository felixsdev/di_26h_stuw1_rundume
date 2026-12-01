// POST /api/friends/:username/accept → accepts their friend request
// Response: 204, no body

export default defineEventHandler(async (event) => {
	const { user, friendship } = await requireFriendTarget(event);

	if (friendshipStatus(friendship, user.sub) !== "incoming") {
		throw createError({
			status: 404,
			message: "This request is no longer open",
		});
	}

	const { error } = await supabase
		.from("friendships")
		.update({ status: "accepted", answered_at: new Date().toISOString() })
		.eq("id", friendship!.id)
		.eq("status", "pending");

	if (error) throw dbError(error);

	return null;
});
