// DELETE /api/friends/:username → declines their request, takes back the own
// one or ends the friendship.
// Declining keeps the row as declined, so they can only ask again after
// CONTACT_COOLDOWN_DAYS (the one who declined may ask any time). Taking back
// and unfriending delete the row, so either can ask again
// Response: 204, no body

export default defineEventHandler(async (event) => {
	const { user, friendship } = await requireFriendTarget(event);

	const status = friendshipStatus(friendship, user.sub);
	if (!friendship || status === "none") {
		throw await apiError(event, 404, "errors.notFriends");
	}

	const { error } =
		status === "incoming"
			? await supabase
					.from("friendships")
					.update({ status: "declined", answered_at: new Date().toISOString() })
					.eq("id", friendship.id)
					.eq("status", "pending")
			: await supabase.from("friendships").delete().eq("id", friendship.id);

	if (error) throw dbError(error);

	return null;
});
