// GET /api/notifications/count → { unread }, for the badge on the bell

export default defineEventHandler(async (event) => {
	const user = await requireUser(event);
	const items = await loadNotifications(user.sub);
	return { unread: items.filter((item) => item.unread).length };
});
