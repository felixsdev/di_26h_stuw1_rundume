// For /api/chats/:slug/...: the logged-in user, and the activity whose chat
// they may read and write. Only the creator and who joined (an accepted row;
// the creator has one too) are in a chat. Throws 401, 404 (no such activity,
// or the chat is deleted: chatExpiresAt) or 403 (not going).
// The photo key never leaves the server, photo is its URL
// Usage: const { user, activity, joinedAt } = await requireChatMember(event);

import type { H3Event } from "h3";

export const requireChatMember = async (event: H3Event) => {
	const user = await requireUser(event);
	// The router only matches these routes with a slug
	const slug = getRouterParam(event, "slug")!;

	// Only the user's own participant row comes along (filter on the embed)
	const { data, error } = await supabase
		.from("activities")
		.select(
			"id, slug, name, icon, photo_path, starts_at, ends_at, lat, lng, user_id, activity_participants(status, created_at)",
		)
		.eq("slug", slug)
		.eq("activity_participants.user_id", user.sub)
		.maybeSingle();

	if (error) throw dbError(error);
	if (!data) throw createError({ status: 404, message: "Activity not found." });

	const { activity_participants, photo_path, ...activity } = data;
	const own = activity_participants.find((row) => row.status === "accepted");
	if (!own) {
		throw createError({
			status: 403,
			message: "Only people going can see this chat.",
		});
	}
	if (!isChatOpen(activity)) {
		throw createError({ status: 404, message: "This chat has been deleted." });
	}

	return {
		user,
		// When the user joined (the creator: when they created it)
		joinedAt: own.created_at,
		activity: {
			...activity,
			photo: photoUrl(photo_path),
			expiresAt: chatExpiresAt(activity),
		},
	};
};
