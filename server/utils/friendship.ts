// Friendships: one row per pair (unique in the Supabase project, whatever the
// direction), pending until the addressee accepts. Declining keeps the row as
// declined, so the requester can only ask again after CONTACT_COOLDOWN_DAYS
// (isCoolingDown); withdrawing and unfriending delete it.
// Usage:
//   const row = await findFriendship(user.sub, other.id);
//   const status = friendshipStatus(row, user.sub);
//   const { count, friends } = await loadFriendsPreview(id);
//   const { user, other, friendship } = await requireFriendTarget(event);
//   await acceptFriendship(friendship.id, t);
//   if (isCoolingDown(row.answered_at)) …

import type { H3Event } from "h3";

type FriendshipRow = Pick<
	Tables<"friendships">,
	"id" | "requester_id" | "addressee_id" | "status"
>;

// Whether a declined request (or group invite) was answered less than
// CONTACT_COOLDOWN_DAYS ago, so it can't be sent again yet
export const isCoolingDown = (answeredAt: string | null) =>
	!!answeredAt &&
	Date.now() - Date.parse(answeredAt) <
		CONTACT_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;

// The pair's row, or null. Both ids come from the session or the database
// (uuids), so they are safe inside the or() filter string
export const findFriendship = async (a: string, b: string) => {
	const { data, error } = await supabase
		.from("friendships")
		.select("id, requester_id, addressee_id, status, answered_at")
		.or(
			`and(requester_id.eq.${a},addressee_id.eq.${b}),and(requester_id.eq.${b},addressee_id.eq.${a})`,
		)
		.maybeSingle();

	if (error) throw dbError(error);
	return data;
};

// The row seen from the viewer's side. A declined request counts as none
// (who asked sees the cooldown when asking again)
export const friendshipStatus = (
	row: FriendshipRow | null | undefined,
	viewerId: string,
): FriendshipStatus => {
	if (!row || row.status === "declined") return "none";
	if (row.status === "accepted") return "friends";
	return row.requester_id === viewerId ? "outgoing" : "incoming";
};

// For /api/friends/:username: the logged-in user, the other person and the
// pair's row (null without one). Throws 401, 404 or 400 (own username)
export const requireFriendTarget = async (event: H3Event) => {
	const { user, other } = await requireOtherUser(
		event,
		"errors.befriendYourself",
	);
	const friendship = await findFriendship(user.sub, other.id);
	return { user, other, friendship };
};

// Accepts a pending request (the row id). Throws a 404 when it isn't open
// anymore, e.g. taken back in the meantime
export const acceptFriendship = async (id: string, t: Translate) => {
	const { data, error } = await supabase
		.from("friendships")
		.update({ status: "accepted", answered_at: new Date().toISOString() })
		.eq("id", id)
		.eq("status", "pending")
		.select("id");

	if (error) throw dbError(error);
	if (data.length === 0) {
		throw createError({ status: 404, message: t("errors.requestClosed") });
	}
};

// The user's friends (accepted), sorted by username, photo keys as URLs.
// Each row embeds both profiles; the one that isn't the user is the friend
// Usage: const friends = await loadFriends(id);
export const loadFriends = async (userId: string): Promise<UserSummary[]> => {
	const { data, error } = await supabase
		.from("friendships")
		.select(
			"requester:profiles!friendships_requester_id_fkey(id, username, photo_path, thumb_path), addressee:profiles!friendships_addressee_id_fkey(id, username, photo_path, thumb_path)",
		)
		.or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
		.eq("status", "accepted");

	if (error) throw dbError(error);

	return data
		.map((row) => (row.requester.id === userId ? row.addressee : row.requester))
		.map(toUserSummary)
		.sort((a, b) => a.username.localeCompare(b.username));
};

// For a profile: how many friends the user has and the newest few
// (PROFILE_FRIENDS_PREVIEW, latest accepted first), without loading them
// all. The full list, by name, is loadFriends (the friends page)
// Usage: const { count, friends } = await loadFriendsPreview(id);
export const loadFriendsPreview = async (userId: string) => {
	const { data, count, error } = await supabase
		.from("friendships")
		.select(
			"requester:profiles!friendships_requester_id_fkey(id, username, photo_path, thumb_path), addressee:profiles!friendships_addressee_id_fkey(id, username, photo_path, thumb_path)",
			{ count: "exact" },
		)
		.or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
		.eq("status", "accepted")
		.order("answered_at", { ascending: false, nullsFirst: false })
		.order("created_at", { ascending: false })
		.limit(PROFILE_FRIENDS_PREVIEW);

	if (error) throw dbError(error);

	return {
		count: count ?? data.length,
		friends: data
			.map((row) =>
				row.requester.id === userId ? row.addressee : row.requester,
			)
			.map(toUserSummary),
	};
};
