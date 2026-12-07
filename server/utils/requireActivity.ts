// Finds the activity in /api/activities/:slug/... (id, creator, start,
// photo key and group), or throws
// a 404. For routes where anyone logged in may act on the activity, not just
// its owner (that is requireOwnActivity)
// Usage: const activity = await requireActivity(event);

import type { H3Event } from "h3";
export const requireActivity = async (event: H3Event) => {
	// The router only matches these routes with a slug
	const slug = getRouterParam(event, "slug")!;

	const { data, error } = await supabase
		.from("activities")
		.select(
			"id, user_id, starts_at, photo_path, thumb_path, group_id, members_only",
		)
		.eq("slug", slug)
		.maybeSingle();

	if (error) throw dbError(error);
	if (!data) throw await apiError(event, 404, "errors.activityNotFound");
	return data;
};
