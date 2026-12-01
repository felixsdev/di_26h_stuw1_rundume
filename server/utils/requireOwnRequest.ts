// Finds the open join request of /api/requests/:id and checks that the given
// user owns its activity: 404 if it doesn't exist or isn't pending anymore,
// 403 if the activity belongs to someone else.
// The secret key skips RLS, so accept and decline run this before they write
// Usage: const request = await requireOwnRequest(event, user.sub);

import type { H3Event } from "h3";
export const requireOwnRequest = async (event: H3Event, userId: string) => {
	// The router only matches these routes with an id
	const id = getRouterParam(event, "id")!;

	const { data, error } = await supabase
		.from("activity_participants")
		.select("id, activities(user_id, starts_at)")
		.eq("id", id)
		.eq("status", "pending")
		.maybeSingle();

	// 22P02: the id is not a valid uuid, so no such request
	if (error && error.code !== "22P02") throw dbError(error);
	if (!data) {
		throw createError({
			status: 404,
			message: "This request is no longer open.",
		});
	}
	// Each participant row points to exactly one activity (many-to-one)
	if (data.activities.user_id !== userId) {
		throw createError({
			status: 403,
			message: "You can only answer requests for your own activities.",
		});
	}
	return data;
};
