// GET /api/notifications → the logged-in user's notifications (NotificationItem[],
// newest first), see server/utils/notifications.ts

export default defineEventHandler(
	async (event): Promise<NotificationItem[]> => {
		const user = await requireUser(event);
		return loadNotifications(user.sub);
	},
);
