// Wraps /api/notifications (the bell in the header and /notifications), so
// pages don't need to know the URLs. Fetching and mutating are split, as in
// useActivities.ts. Lazy, see LoadOptions in useActivities.ts.
//
// Usage:
//   const { notifications, error } = await useNotifications();
//   const { unread } = await useNotificationCount();
//   const { markSeen, accept, decline, remove } = useNotificationActions();

export const useNotifications = async ({ lazy = true }: LoadOptions = {}) => {
	const { data: notifications, error } = await useFetch(
		dataKeys.notifications.url,
		{
			key: dataKeys.notifications.key,
			lazy,
			getCachedData: staleWhileRevalidate,
		},
	);
	return { notifications, error };
};

// Unread notifications for the badge, 0 until loaded. Loads again at most
// once a minute while moving between pages (HEADER_REFRESH), and right after
// own actions that change it; there is no live update
export const useNotificationCount = async () => {
	const { data } = await useFetch(dataKeys.notificationCount.url, {
		key: dataKeys.notificationCount.key,
		lazy: true,
		getCachedData: revalidateAfter(HEADER_REFRESH),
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
		await refreshNuxtData(dataKeys.notificationCount.key);
	};

	// A join request changes the activity (participants) and the calendar
	const afterJoinAnswer = (slug: string) =>
		refreshNuxtData([
			dataKeys.notifications.key,
			dataKeys.notificationCount.key,
			dataKeys.activity(slug).key,
			dataKeys.calendar.key,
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
	const { data: list } = useNuxtData<NotificationItem[]>(
		dataKeys.notifications.key,
	);
	const remove = async (item: NotificationItem) => {
		await $fetch(`/api/notifications/${encodeURIComponent(item.key)}`, {
			method: "DELETE",
		});
		if (list.value) list.value = list.value.filter((it) => it.key !== item.key);
		await refreshNuxtData(dataKeys.notificationCount.key);
	};

	return { markSeen, accept, decline, remove };
};
