// POST /api/invites/:id/decline → the invited user says no to a group
// invite. The row stays as declined (no notification for the inviter); a
// member can invite them again later
// Response: 204, no body

export default defineEventHandler(async (event) => {
	const user = await requireUser(event);
	const invite = await requireOwnInvite(event, user.sub);

	const { error } = await supabase
		.from("group_invites")
		.update({ status: "declined", answered_at: new Date().toISOString() })
		.eq("id", invite.id)
		.eq("status", "pending");
	if (error) throw dbError(error);

	return null;
});
