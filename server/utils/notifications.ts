// Builds the logged-in user's notifications (NotificationItem[], newest first) from
// friendships and activity_participants:
// - open requests: friend requests to them, join requests on their activities
//   that haven't started (the accept route has the same rule)
// - answers to their own requests from the last NOTIFICATIONS_DAYS (answered_at)
// unread: newer than profiles.notifications_seen_at (POST /api/notifications/seen)
// Removed ones (notification_dismissals, DELETE /api/notifications/:key) are left out
// Used by GET /api/notifications and GET /api/notifications/count
// Usage: const items = await loadNotifications(user.sub);

const PROFILE = "id, username, photo_path";
const ACTIVITY = "id, slug, name, photo_path, icon, starts_at, user_id";

const toActivity = (activity: {
	slug: string;
	name: string;
	photo_path: string | null;
	icon: string | null;
}) => ({
	slug: activity.slug,
	name: activity.name,
	photo: photoUrl(activity.photo_path),
	icon: activity.icon,
});

export const loadNotifications = async (
	userId: string,
): Promise<NotificationItem[]> => {
	const now = new Date().toISOString();
	const since = new Date(
		Date.now() - NOTIFICATIONS_DAYS * 24 * 60 * 60 * 1000,
	).toISOString();

	const [
		seen,
		dismissed,
		friendRequests,
		friendAnswers,
		joinRequests,
		joinAnswers,
	] = await Promise.all([
		supabase
			.from("profiles")
			.select("notifications_seen_at")
			.eq("id", userId)
			.single(),
		supabase
			.from("notification_dismissals")
			.select("key")
			.eq("user_id", userId),
		supabase
			.from("friendships")
			.select(
				`id, created_at, requester:profiles!friendships_requester_id_fkey(${PROFILE})`,
			)
			.eq("addressee_id", userId)
			.eq("status", "pending"),
		supabase
			.from("friendships")
			.select(
				`id, answered_at, addressee:profiles!friendships_addressee_id_fkey(${PROFILE})`,
			)
			.eq("requester_id", userId)
			.eq("status", "accepted")
			.gte("answered_at", since)
			.order("answered_at", { ascending: false })
			.limit(NOTIFICATIONS_LIMIT),
		// !inner: only rows whose activity matches the filters below
		supabase
			.from("activity_participants")
			.select(
				`id, created_at, request_message, profiles(${PROFILE}), activities!inner(${ACTIVITY})`,
			)
			.eq("status", "pending")
			.eq("activities.user_id", userId)
			.gt("activities.starts_at", now),
		supabase
			.from("activity_participants")
			.select(
				`id, status, answered_at, decline_message, activities(${ACTIVITY})`,
			)
			.eq("user_id", userId)
			.in("status", ["accepted", "declined"])
			.gte("answered_at", since)
			.order("answered_at", { ascending: false })
			.limit(NOTIFICATIONS_LIMIT),
	]);

	for (const result of [
		seen,
		dismissed,
		friendRequests,
		friendAnswers,
		joinRequests,
		joinAnswers,
	]) {
		if (result.error) throw dbError(result.error);
	}

	const seenAt = Date.parse(seen.data!.notifications_seen_at);
	const item = <T extends { type: string; at: string }>(
		fields: T,
		rowId: string,
	) => ({
		...fields,
		key: notificationKey(fields.type, rowId),
		unread: Date.parse(fields.at) > seenAt,
	});

	const items: NotificationItem[] = [
		...friendRequests.data!.map((row) =>
			item(
				{
					type: "friend_request" as const,
					at: row.created_at,
					user: toUserSummary(row.requester),
				},
				row.id,
			),
		),
		...joinRequests.data!.map((row) =>
			item(
				{
					type: "join_request" as const,
					at: row.created_at,
					id: row.id,
					user: toUserSummary(row.profiles),
					activity: toActivity(row.activities),
					message: row.request_message,
				},
				row.id,
			),
		),
		...friendAnswers.data!.map((row) =>
			item(
				{
					type: "friend_accepted" as const,
					at: row.answered_at!,
					user: toUserSummary(row.addressee),
				},
				row.id,
			),
		),
		...joinAnswers.data!.map((row) =>
			item(
				row.status === "declined"
					? {
							type: "join_declined" as const,
							at: row.answered_at!,
							activity: toActivity(row.activities),
							message: row.decline_message,
						}
					: {
							type: "join_accepted" as const,
							at: row.answered_at!,
							activity: toActivity(row.activities),
						},
				row.id,
			),
		),
	];

	const hidden = new Set(dismissed.data!.map((row) => row.key));
	return items
		.filter((it) => !hidden.has(it.key))
		.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
};
