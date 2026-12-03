// Group invites (group_invites, RLS on without policies: only through these
// and the routes). A member invites someone (POST /api/groups/:slug/invites),
// it shows up in their notifications, they accept (= join) or decline. One
// row per group and person: inviting again after an answer replaces it, so
// the new invite is a new notification.
// Usage:
//   const invite = await findOpenInvite(group.id, user.sub);
//   const invite = await requireOwnInvite(event, user.sub);
//   await acceptInvite(invite);

import type { H3Event } from "h3";

// The user's open invite to a group, with who sent it, or null
export const findOpenInvite = async (groupId: string, userId: string) => {
	const { data, error } = await supabase
		.from("group_invites")
		.select(
			"id, inviter:profiles!group_invites_inviter_id_fkey(username, photo_path)",
		)
		.eq("group_id", groupId)
		.eq("invitee_id", userId)
		.eq("status", "pending")
		.maybeSingle();
	if (error) throw dbError(error);
	return data;
};

// The open invite of /api/invites/:id, if it is the logged-in user's: 404
// for any other (gone, answered, someone else's), so ids can't be probed.
// The secret key skips RLS, so accept and decline run this before they write
export const requireOwnInvite = async (event: H3Event, userId: string) => {
	// The router only matches these routes with an id
	const id = getRouterParam(event, "id")!;

	const { data, error } = await supabase
		.from("group_invites")
		.select("id, group_id, groups(slug)")
		.eq("id", id)
		.eq("invitee_id", userId)
		.eq("status", "pending")
		.maybeSingle();

	// 22P02: the id is not a valid uuid, so no such invite
	if (error && error.code !== "22P02") throw dbError(error);
	if (!data) {
		throw createError({
			status: 404,
			message: "This invite is no longer open.",
		});
	}
	return data;
};

// Joins the group and marks the invite accepted (the inviter's notification).
// Joining twice (two taps) is no error
export const acceptInvite = async (
	invite: { id: string; group_id: string },
	userId: string,
) => {
	const { error: joinError } = await supabase
		.from("group_members")
		.upsert(
			{ group_id: invite.group_id, user_id: userId },
			{ onConflict: "group_id,user_id", ignoreDuplicates: true },
		);
	if (joinError) throw dbError(joinError);

	const { error } = await supabase
		.from("group_invites")
		.update({ status: "accepted", answered_at: new Date().toISOString() })
		.eq("id", invite.id)
		.eq("status", "pending");
	if (error) throw dbError(error);
};
