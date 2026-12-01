// POST /api/friends/:username/accept → accepts their friend request
// Response: 204, no body

export default defineEventHandler(async (event) => {
	const { user, friendship } = await requireFriendTarget(event);

	if (friendshipStatus(friendship, user.sub) !== "incoming") {
		throw createError({
			status: 404,
			message: "This request is no longer open.",
		});
	}

	await acceptFriendship(friendship!.id);
	return null;
});
