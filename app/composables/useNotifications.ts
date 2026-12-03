// Wraps /api/notifications (the bell in the header and /notifications), so
// pages don't need to know the URLs. Fetching and mutating are split, as in
// useActivities.ts. Lazy, see LoadOptions in useActivities.ts.
//
// Usage:
//   const { notifications, error } = await useNotifications();
//   const { unread } = await useNotificationCount();
//   const { markSeen, accept, decline, remove } = useNotificationActions();

export const NOTIFICATIONS_KEY = "notifications";
export const NOTIFICATION_COUNT_KEY = "notification-count";

export const useNotifications = async ({ lazy = true }: LoadOptions = {}) => {
	const { data: notifications, error } = await useFetch("/api/notifications", {
		key: NOTIFICATIONS_KEY,
		lazy,
		getCachedData: staleWhileRevalidate,
	});
	return { notifications, error };
};

// Unread notifications for the badge, 0 until loaded. Loads again with every
// page (staleWhileRevalidate), there is no live update
export const useNotificationCount = async () => {
	const { data } = await useFetch("/api/notifications/count", {
		key: NOTIFICATION_COUNT_KEY,
		lazy: true,
		getCachedData: staleWhileRevalidate,
	});
	const unread = computed(() => data.value?.unread ?? 0);
	return { unread };
};

// Errors are thrown; use apiErrorMessage() to display them
export const useNotificationActions = () => {
	const { acceptFriend, removeFriend } = useFriendActions();
	const { acceptRequest, declineRequest } = useParticipationActions();
	const { acceptInvite, declineInvite } = useGroupActions();

	// Everything shown counts as read: the badge goes away. The list keeps
	// its dots until it loads again
	const markSeen = async () => {
		await $fetch("/api/notifications/seen", { method: "POST" });
		await refreshNuxtData(NOTIFICATION_COUNT_KEY);
	};

	// A join request changes the activity (participants) and the calendar
	const afterJoinAnswer = (slug: string) =>
		refreshNuxtData([
			NOTIFICATIONS_KEY,
			NOTIFICATION_COUNT_KEY,
			`activity-${slug}`,
			"calendar",
		]);

	// Only open requests (friend_request, join_request, group_invite) have
	// answers. An accepted group invite joins the group.
	// message: optional, only for a declined join request (to the person who asked)
	const accept = async (item: NotificationItem) => {
		if (item.type === "friend_request") await acceptFriend(item.user.username);
		if (item.type === "join_request") {
			await acceptRequest(item.id);
			await afterJoinAnswer(item.activity.slug);
		}
		if (item.type === "group_invite") await acceptInvite(item.id);
	};

	const decline = async (item: NotificationItem, message?: string) => {
		if (item.type === "friend_request") await removeFriend(item.user.username);
		if (item.type === "join_request") {
			await declineRequest(item.id, message);
			await afterJoinAnswer(item.activity.slug);
		}
		if (item.type === "group_invite") await declineInvite(item.id);
	};

	// Removes one from the list (stored, so it stays away). The card goes at
	// once, the badge follows
	const { data: list } = useNuxtData<NotificationItem[]>(NOTIFICATIONS_KEY);
	const remove = async (item: NotificationItem) => {
		await $fetch(`/api/notifications/${encodeURIComponent(item.key)}`, {
			method: "DELETE",
		});
		if (list.value) list.value = list.value.filter((it) => it.key !== item.key);
		await refreshNuxtData(NOTIFICATION_COUNT_KEY);
	};

	return { markSeen, accept, decline, remove };
};
