// DELETE /api/friends/:username → declines their request, takes back the own
// one or ends the friendship. The row is deleted, so either can ask again
// Response: 204, no body

export default defineEventHandler(async (event) => {
	const { friendship } = await requireFriendTarget(event);

	if (!friendship) {
		throw await apiError(event, 404, "errors.notFriends");
	}

	const { error } = await supabase
		.from("friendships")
		.delete()
		.eq("id", friendship.id);

	if (error) throw dbError(error);

	return null;
});
