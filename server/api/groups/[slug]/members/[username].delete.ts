// DELETE /api/groups/:slug/members/:username → leave the group (own
// username) or, as the owner, remove someone. The owner can't leave: they
// hand the group over (owner.put.ts) or delete it first.
// Nobody goes while they have an upcoming activity in the group (their own,
// or joined or asked to join, openGroupActivities): 409 naming them, the
// app warns first
// Response: 204, no body

export default defineEventHandler(async (event) => {
	const { user, group } = await requireGroupMember(event);
	// The router only matches this route with a username
	const username = getRouterParam(event, "username", { decode: true })!;

	const { data: profile, error: profileError } = await supabase
		.from("profiles")
		.select("id")
		.eq("username", username)
		.maybeSingle();
	if (profileError) throw dbError(profileError);
	if (!profile) throw createError({ status: 404, message: "User not found." });

	const isSelf = profile.id === user.sub;
	const isOwner = group.owner_id === user.sub;
	if (!isSelf && !isOwner) {
		throw createError({
			status: 403,
			message: "Only the owner can remove members.",
		});
	}
	if (profile.id === group.owner_id) {
		throw createError({
			status: 409,
			message: "The owner can't leave. Make someone else the owner first.",
		});
	}

	const open = await openGroupActivities(group.id, profile.id);
	if (open.length) {
		const names = open.map((name) => `“${name}”`).join(", ");
		throw createError({
			status: 409,
			message: isSelf
				? `You can't leave while you're in upcoming activities of this group: ${names}. Leave them (your own: delete them or move them out of the group) or wait until they have started.`
				: `${username} is in upcoming activities of this group: ${names}. You can remove them once these have started.`,
		});
	}

	const { error } = await supabase
		.from("group_members")
		.delete()
		.eq("group_id", group.id)
		.eq("user_id", profile.id);
	if (error) throw dbError(error);

	return null;
});
