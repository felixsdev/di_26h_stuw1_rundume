// GET /api/notifications/count → { unread }, for the badge on the bell.
// One query: notification_count (Supabase project) counts with the same rules
// and limits as the list (server/utils/notifications.ts), so the badge and
// the list's dots agree

export default defineEventHandler(async (event) => {
	const user = await requireUser(event);
	const since = new Date(
		Date.now() - NOTIFICATIONS_DAYS * 24 * 60 * 60 * 1000,
	).toISOString();

	const { data, error } = await supabase.rpc("notification_count", {
		p_user_id: user.sub,
		p_since: since,
		p_limit: NOTIFICATIONS_LIMIT,
	});
	if (error) throw dbError(error);

	return { unread: data };
});
