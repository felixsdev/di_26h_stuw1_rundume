// PUT /api/groups/:slug/owner → the owner hands the group to another member
// Body: { username }. The old owner stays a member
// Response: 204, no body

export default defineEventHandler(async (event) => {
	const { user, group } = await requireGroupOwner(event);
	const body = await readBody<{ username?: unknown }>(event);
	const username = body?.username;
	if (typeof username !== "string" || !username) {
		throw await apiError(event, 400, "errors.chooseMember");
	}

	// eq, not ilike: the name comes from the member list
	const { data: profile, error: profileError } = await supabase
		.from("profiles")
		.select("id, group_members(user_id)")
		.eq("username", username)
		.eq("group_members.group_id", group.id)
		.maybeSingle();
	if (profileError) throw dbError(profileError);
	if (!profile || profile.group_members.length === 0) {
		throw await apiError(event, 404, "errors.notAMember");
	}
	if (profile.id === user.sub) {
		throw await apiError(event, 400, "errors.alreadyOwner");
	}

	const { error } = await supabase
		.from("groups")
		.update({ owner_id: profile.id })
		.eq("id", group.id);
	if (error) throw dbError(error);

	return null;
});
