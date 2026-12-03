// POST /api/groups/:slug/members → the logged-in user joins the group.
// A public group for anyone, a private one only with an open invite (from
// a member, POST /api/groups/:slug/invites). An open invite is accepted with
// it. Already a member: nothing changes
// Response: 201, no body

export default defineEventHandler(async (event) => {
	const { user, group, member } = await requireGroup(event);

	if (!member) {
		const invite = await findOpenInvite(group.id, user.sub);
		// Like GET: without an invite a private group doesn't exist for them
		if (!group.is_public && !invite) {
			throw createError({ status: 404, message: "Group not found." });
		}
		if (invite) {
			await acceptInvite({ id: invite.id, group_id: group.id }, user.sub);
		} else {
			// upsert: joining twice at once (two taps) is no error
			const { error } = await supabase
				.from("group_members")
				.upsert(
					{ group_id: group.id, user_id: user.sub },
					{ onConflict: "group_id,user_id", ignoreDuplicates: true },
				);
			if (error) throw dbError(error);
		}
	}

	setResponseStatus(event, 201);
	return null;
});
