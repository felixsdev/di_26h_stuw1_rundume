// Finds the id of the activity in /api/activities/:slug/..., or throws a 404.
// For routes where anyone logged in may act on the activity, not just its
// owner (that is requireOwnActivity)
// Usage: const activityId = await requireActivityId(event);

import type { H3Event } from "h3";
export const requireActivityId = async (event: H3Event) => {
	// The router only matches these routes with a slug
	const slug = getRouterParam(event, "slug")!;

	const { data, error } = await supabase
		.from("activities")
		.select("id")
		.eq("slug", slug)
		.maybeSingle();

	if (error) throw dbError(error);
	if (!data) throw createError({ status: 404, message: "Activity not found" });
	return data.id;
};
