// For /api/groups/:slug/...: the logged-in user, the group and the user's
// member row (null = not a member). The secret key skips RLS, so every group
// route runs one of these before it reads or writes.
// - requireGroup: anyone logged in, 404 if there is no such group
// - requireGroupMember: also 403 for non-members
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

	// Only the user's own member row comes along (filter on the embed)
	const { data, error } = await supabase
		.from("groups")
		.select(
			"id, slug, name, description, photo_path, icon, is_public, owner_id, created_at, group_members(created_at)",
		)
		.eq("slug", slug)
		.eq("group_members.user_id", user.sub)
		.maybeSingle();

	if (error) throw dbError(error);
	if (!data) throw createError({ status: 404, message: "Group not found." });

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
		throw createError({
			status: 403,
			message: "Only members can do this.",
		});
	}
	return { ...found, member: found.member };
};

export const requireGroupOwner = async (event: H3Event) => {
	const found = await requireGroupMember(event);
	if (found.group.owner_id !== found.user.sub) {
		throw createError({
			status: 403,
			message: "Only the owner can change this group.",
		});
	}
	return found;
};
