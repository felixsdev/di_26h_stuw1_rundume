// For /api/groups/:slug/...: the logged-in user, the group and the user's
// member row (null = not a member). The secret key skips RLS, so every group
// route runs one of these before it reads or writes.
// - requireGroup: anyone logged in, 404 if there is no such group
// - requireGroupMember: also 403 for non-members (404 for a private group
//   without an open invite)
// - requireGroupOwner: also 403 for anyone but the owner
// The photo key stays on the server unless a route sends its URL
// Usage:
//   const { user, group, member } = await requireGroup(event);
//   const { user, group, member } = await requireGroupMember(event);
//   const { user, group } = await requireGroupOwner(event);

import type { H3Event } from "h3";

export const requireGroup = async (event: H3Event) => {
	const user = await requireUser(event);
	// The router only matches these routes with a slug
	const slug = getRouterParam(event, "slug")!;

	// Only the user's own member row comes along (filter on the embed), with
	// their username (member.profiles.username: own chat messages)
	const { data, error } = await supabase
		.from("groups")
		.select(
			"id, slug, name, description, photo_path, thumb_path, icon, is_public, owner_id, created_at, group_members(created_at, profiles(username))",
		)
		.eq("slug", slug)
		.eq("group_members.user_id", user.sub)
		.maybeSingle();

	if (error) throw dbError(error);
	if (!data) throw await apiError(event, 404, "errors.groupNotFound");

	const { group_members, ...group } = data;
	return {
		user,
		group,
		// When the user joined (the owner: when they created it)
		member: group_members[0] ?? null,
	};
};

export const requireGroupMember = async (event: H3Event) => {
	const found = await requireGroup(event);
	if (!found.member) {
		// Like GET /api/groups/:slug: a private group doesn't exist for anyone
		// without an invite, so its slug can't be probed
		const { group, user } = found;
		if (!group.is_public && !(await findOpenInvite(group.id, user.sub))) {
			throw await apiError(event, 404, "errors.groupNotFound");
		}
		throw await apiError(event, 403, "errors.onlyMembers");
	}
	return { ...found, member: found.member };
};

export const requireGroupOwner = async (event: H3Event) => {
	const found = await requireGroupMember(event);
	if (found.group.owner_id !== found.user.sub) {
		throw await apiError(event, 403, "errors.onlyOwnerChange");
	}
	return found;
};
