// Finds the activity of /api/activities/:slug and checks that the given user
// owns it: 404 if it doesn't exist, 403 if someone else created it.
// The secret key skips RLS, so PATCH and DELETE run this before they write
// Usage: const activity = await requireOwnActivity(event, user.sub);

import type { H3Event } from "h3";
import { serverSupabaseServiceRole } from "#supabase/server";

export const requireOwnActivity = async (event: H3Event, userId: string) => {
	// The router only matches these routes with a slug
	const slug = getRouterParam(event, "slug")!;

	const { data, error } = await serverSupabaseServiceRole(event)
		.from("activities")
		.select("id, user_id")
		.eq("slug", slug)
		.maybeSingle();

	if (error) throw dbError(error);
	if (!data) throw httpError(404, "Activity not found");
	if (data.user_id !== userId) {
		throw httpError(403, "You can only change your own activities");
	}
	return data;
};
