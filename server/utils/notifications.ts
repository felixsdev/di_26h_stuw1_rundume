// Builds the logged-in user's notifications (NotificationItem[], newest first) from
// friendships and activity_participants:
// - open requests: friend requests to them, join requests on their activities
//   that haven't started (the accept route has the same rule)
// - answers to their own requests from the last NOTIFICATIONS_DAYS (answered_at)
// unread: newer than profiles.notifications_seen_at (POST /api/notifications/seen)
// Used by GET /api/notifications and GET /api/notifications/count
// Usage: const items = await loadNotifications(user.sub);

const PROFILE = "id, username, photo_path";
const ACTIVITY = "id, slug, name, photo_path, icon, starts_at, user_id";

const toFriend = (profile: {
	username: string;
	photo_path: string | null;
}) => ({
	username: profile.username,
	photo: photoUrl(profile.photo_path),
});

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

	const [seen, friendRequests, friendAnswers, joinRequests, joinAnswers] =
		await Promise.all([
			supabase
				.from("profiles")
				.select("notifications_seen_at")
				.eq("id", userId)
				.single(),
			supabase
				.from("friendships")
				.select(
					`created_at, requester:profiles!friendships_requester_id_fkey(${PROFILE})`,
				)
				.eq("addressee_id", userId)
				.eq("status", "pending"),
			supabase
				.from("friendships")
				.select(
					`answered_at, addressee:profiles!friendships_addressee_id_fkey(${PROFILE})`,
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
				.select(`status, answered_at, decline_message, activities(${ACTIVITY})`)
				.eq("user_id", userId)
				.in("status", ["accepted", "declined"])
				.gte("answered_at", since)
				.order("answered_at", { ascending: false })
				.limit(NOTIFICATIONS_LIMIT),
		]);

	for (const result of [
		seen,
		friendRequests,
		friendAnswers,
		joinRequests,
		joinAnswers,
	]) {
		if (result.error) throw dbError(result.error);
	}

	const seenAt = Date.parse(seen.data!.notifications_seen_at);
	const item = <T extends { at: string }>(fields: T) => ({
		...fields,
		unread: Date.parse(fields.at) > seenAt,
	});

	const items: NotificationItem[] = [
		...friendRequests.data!.map((row) =>
			item({
				type: "friend_request" as const,
				at: row.created_at,
				user: toFriend(row.requester),
			}),
		),
		...joinRequests.data!.map((row) =>
			item({
				type: "join_request" as const,
				at: row.created_at,
				id: row.id,
				user: toFriend(row.profiles),
				activity: toActivity(row.activities),
				message: row.request_message,
			}),
		),
		...friendAnswers.data!.map((row) =>
			item({
				type: "friend_accepted" as const,
				at: row.answered_at!,
				user: toFriend(row.addressee),
			}),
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
			),
		),
	];

	return items.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
};
