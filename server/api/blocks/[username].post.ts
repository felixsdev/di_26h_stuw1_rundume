// POST /api/blocks/:username → the logged-in user blocks that person
// (server/utils/blocks.ts). Ends what is between them: the friendship or an
// open friend request (either way), and open group invites between the two.
// Blocking twice is no error
// Response: 201, no body

export default defineEventHandler(async (event) => {
	const { user, other } = await requireOtherUser(event, "errors.blockYourself");

	const { error } = await supabase
		.from("blocks")
		.upsert(
			{ blocker_id: user.sub, blocked_id: other.id },
			{ onConflict: "blocker_id,blocked_id", ignoreDuplicates: true },
		);
	if (error) throw dbError(error);

	// Both ids are uuids from the session and the database, so they are safe
	// in the or() filter strings
	const pair = `and(requester_id.eq.${user.sub},addressee_id.eq.${other.id}),and(requester_id.eq.${other.id},addressee_id.eq.${user.sub})`;
	const invites = `and(inviter_id.eq.${user.sub},invitee_id.eq.${other.id}),and(inviter_id.eq.${other.id},invitee_id.eq.${user.sub})`;
	const [friendship, invite] = await Promise.all([
		supabase.from("friendships").delete().or(pair),
		supabase.from("group_invites").delete().eq("status", "pending").or(invites),
	]);
	if (friendship.error) throw dbError(friendship.error);
	if (invite.error) throw dbError(invite.error);

	setResponseStatus(event, 201);
	return null;
});
