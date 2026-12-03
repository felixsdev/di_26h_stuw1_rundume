// POST /api/invites/:id/accept → the invited user accepts a group invite
// (from their notifications) and joins the group
// Response: { slug } of the group, to open it

export default defineEventHandler(async (event) => {
	const user = await requireUser(event);
	const invite = await requireOwnInvite(event, user.sub);

	await acceptInvite(invite, user.sub);

	// Each invite points to exactly one group (many-to-one)
	return { slug: invite.groups.slug };
});
