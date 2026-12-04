// Finds the activity of /api/activities/:slug (requireActivity) and checks that
// the given user owns it: 404 if it doesn't exist, 403 if someone else created it.
// The secret key skips RLS, so PATCH and DELETE run this before they write
// Usage: const activity = await requireOwnActivity(event, user.sub);

import type { H3Event } from "h3";
export const requireOwnActivity = async (event: H3Event, userId: string) => {
	const activity = await requireActivity(event);
	if (activity.user_id !== userId) {
		throw await apiError(event, 403, "errors.onlyOwnActivities");
	}
	return activity;
};
