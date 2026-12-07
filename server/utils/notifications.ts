// Builds the logged-in user's notifications (NotificationItem[], newest first) from
// friendships, activity_participants and group_invites:
// - open requests: friend requests to them, join requests on their activities
//   that haven't started (the accept route has the same rule), group invites
// - answers to their own requests from the last NOTIFICATIONS_DAYS
//   (answered_at), and the group invites they sent that were accepted
// unread: newer than profiles.notifications_seen_at (POST /api/notifications/seen)
// Removed ones (notification_dismissals, DELETE /api/notifications/:key) are left out
// Used by GET /api/notifications and GET /api/notifications/count
// Usage: const items = await loadNotifications(user.sub);

const PROFILE = "id, username, photo_path, thumb_path";
const ACTIVITY =
	"id, slug, name, photo_path, thumb_path, icon, starts_at, user_id";
const GROUP = "slug, name, photo_path, thumb_path, icon";

const toActivity = (activity: {
	slug: string;
	name: string;
	photo_path: string | null;
	thumb_path: string | null;
	icon: string | null;
}) => ({
	slug: activity.slug,
	name: activity.name,
	photo: thumbUrl(activity),
	icon: activity.icon,
});

// Same fields as an activity: slug, name and the cover
const toGroup = toActivity;

export const loadNotifications = async (
	userId: string,
): Promise<NotificationItem[]> => {
	const now = new Date().toISOString();
	const since = new Date(
		Date.now() - NOTIFICATIONS_DAYS * 24 * 60 * 60 * 1000,
	).toISOString();

	// Each list at most NOTIFICATIONS_LIMIT, newest first (the same limits
	// as notification_count, Supabase project, the bell's count)
	const [
		seen,
		friendRequests,
		friendAnswers,
		joinRequests,
		joinAnswers,
		groupInvites,
		inviteAnswers,
	] = await Promise.all([
		supabase
			.from("profiles")
			.select("notifications_seen_at")
			.eq("id", userId)
			.single(),
		supabase
			.from("friendships")
			.select(
				`id, created_at, requester:profiles!friendships_requester_id_fkey(${PROFILE})`,
			)
			.eq("addressee_id", userId)
			.eq("status", "pending")
			.order("created_at", { ascending: false })
			.limit(NOTIFICATIONS_LIMIT),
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
			.gt("activities.starts_at", now)
			.order("created_at", { ascending: false })
			.limit(NOTIFICATIONS_LIMIT),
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
		supabase
			.from("group_invites")
			.select(
				`id, created_at, inviter:profiles!group_invites_inviter_id_fkey(${PROFILE}), groups(${GROUP})`,
			)
			.eq("invitee_id", userId)
			.eq("status", "pending")
			.order("created_at", { ascending: false })
			.limit(NOTIFICATIONS_LIMIT),
		supabase
			.from("group_invites")
			.select(
				`id, answered_at, invitee:profiles!group_invites_invitee_id_fkey(${PROFILE}), groups(${GROUP})`,
			)
			.eq("inviter_id", userId)
			.eq("status", "accepted")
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
		groupInvites,
		inviteAnswers,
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
		// Each invite points to exactly one group and person (many-to-one)
		...groupInvites.data!.map((row) =>
			item(
				{
					type: "group_invite" as const,
					at: row.created_at,
					id: row.id,
					user: toUserSummary(row.inviter),
					group: toGroup(row.groups),
				},
				row.id,
			),
		),
		...inviteAnswers.data!.map((row) =>
			item(
				{
					type: "group_invite_accepted" as const,
					at: row.answered_at!,
					user: toUserSummary(row.invitee),
					group: toGroup(row.groups),
				},
				row.id,
			),
		),
	];

	// Removed ones. A notification is removed after it appeared, so only
	// removals since the oldest one here can match (the table keeps every
	// key ever removed)
	if (!items.length) return [];
	const oldest = new Date(
		Math.min(...items.map((it) => Date.parse(it.at))),
	).toISOString();
	const { data: dismissed, error } = await supabase
		.from("notification_dismissals")
		.select("key")
		.eq("user_id", userId)
		.gte("created_at", oldest);
	if (error) throw dbError(error);
	const hidden = new Set(dismissed.map((row) => row.key));
	return items
		.filter((it) => !hidden.has(it.key))
		.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
};
