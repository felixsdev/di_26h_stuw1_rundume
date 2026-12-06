// POST /api/groups/:slug/invites → a member invites someone to the group
// (any member may). It shows up in their notifications to accept or
// decline. Invited already (open invite): nothing changes. An earlier
// answered invite is replaced, so the new one is a new notification; a
// declined one only after CONTACT_COOLDOWN_DAYS (409)
// Body: { username }
// Response: 201, no body

export default defineEventHandler(async (event) => {
	const { user, group } = await requireGroupMember(event);
	const body = await readBody<{ username?: unknown }>(event);
	const username = body?.username;
	if (typeof username !== "string" || !username) {
		throw await apiError(event, 400, "errors.chooseInvitee");
	}

	// eq, not ilike: the name comes from the search results. With their member
	// row in this group, if any (filter on the embed)
	const { data: profile, error: profileError } = await supabase
		.from("profiles")
		.select("id, group_members(user_id)")
		.eq("username", username)
		.eq("group_members.group_id", group.id)
		.maybeSingle();
	if (profileError) throw dbError(profileError);
	if (!profile) throw await apiError(event, 404, "errors.userNotFound");
	if (profile.group_members.length) {
		throw await apiError(event, 409, "errors.alreadyInGroup", { username });
	}
	// Not when either one blocked the other (server/utils/blocks.ts)
	await assertNotBlocked(event, user.sub, profile.id);

	// Declined lately: not again until CONTACT_COOLDOWN_DAYS have passed,
	// whoever in the group asks
	const { data: declined, error: declinedError } = await supabase
		.from("group_invites")
		.select("answered_at")
		.eq("group_id", group.id)
		.eq("invitee_id", profile.id)
		.eq("status", "declined")
		.maybeSingle();
	if (declinedError) throw dbError(declinedError);
	if (declined && isCoolingDown(declined.answered_at)) {
		throw await apiError(event, 409, "errors.inviteCooldown", {
			username,
			days: CONTACT_COOLDOWN_DAYS,
		});
	}

	// An answered invite (accepted and left since, or declined long enough
	// ago) makes room for the new one: one row per group and person (unique)
	const { error: oldError } = await supabase
		.from("group_invites")
		.delete()
		.eq("group_id", group.id)
		.eq("invitee_id", profile.id)
		.neq("status", "pending");
	if (oldError) throw dbError(oldError);

	const { error } = await supabase.from("group_invites").insert({
		group_id: group.id,
		inviter_id: user.sub,
		invitee_id: profile.id,
	});
	// 23505: an open invite is there already (or two taps at once): fine
	if (error && error.code !== "23505") throw dbError(error);

	setResponseStatus(event, 201);
	return null;
});
