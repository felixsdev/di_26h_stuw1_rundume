// GET /api/notifications → the logged-in user's notifications (Notification[],
// newest first), see server/utils/notifications.ts

export default defineEventHandler(async (event): Promise<Notification[]> => {
	const user = await requireUser(event);
	return loadNotifications(user.sub);
});
