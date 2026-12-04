// POST /api/friends/:username/accept → accepts their friend request
// Response: 204, no body

export default defineEventHandler(async (event) => {
	// Messages in the request's language (server/utils/translate.ts)
	const t = await serverT(event);
	const { user, friendship } = await requireFriendTarget(event);

	if (friendshipStatus(friendship, user.sub) !== "incoming") {
		throw await apiError(event, 404, "errors.requestClosed");
	}

	await acceptFriendship(friendship!.id, t);
	return null;
});
