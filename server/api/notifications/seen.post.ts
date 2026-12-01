// POST /api/notifications/seen → everything up to now counts as read
// (/notifications calls it once its list is shown)
// Response: 204, no body

export default defineEventHandler(async (event) => {
	const user = await requireUser(event);

	const { error } = await supabase
		.from("profiles")
		.update({ notifications_seen_at: new Date().toISOString() })
		.eq("id", user.sub);

	if (error) throw dbError(error);

	return null;
});
