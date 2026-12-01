// Friendships: one row per pair (unique in the Supabase project, whatever the
// direction), pending until the addressee accepts. Declining, withdrawing and
// unfriending delete the row.
// Usage:
//   const row = await findFriendship(user.sub, other.id);
//   const status = friendshipStatus(row, user.sub);
//   const { user, other, friendship } = await requireFriendTarget(event);

import type { H3Event } from "h3";

type FriendshipRow = Pick<
	Tables<"friendships">,
	"id" | "requester_id" | "addressee_id" | "status"
>;

// The pair's row, or null. Both ids come from the session or the database
// (uuids), so they are safe inside the or() filter string
export const findFriendship = async (a: string, b: string) => {
	const { data, error } = await supabase
		.from("friendships")
		.select("id, requester_id, addressee_id, status")
		.or(
			`and(requester_id.eq.${a},addressee_id.eq.${b}),and(requester_id.eq.${b},addressee_id.eq.${a})`,
		)
		.maybeSingle();

	if (error) throw dbError(error);
	return data;
};

// The row seen from the viewer's side
export const friendshipStatus = (
	row: FriendshipRow | null | undefined,
	viewerId: string,
): FriendshipStatus => {
	if (!row) return "none";
	if (row.status === "accepted") return "friends";
	return row.requester_id === viewerId ? "outgoing" : "incoming";
};

// For /api/friends/:username: the logged-in user, the other person and the
// pair's row (null without one). Throws 401, 404 or 400 (own username)
export const requireFriendTarget = async (event: H3Event) => {
	const { user, other } = await requireOtherUser(
		event,
		"You can't add yourself as a friend",
	);
	const friendship = await findFriendship(user.sub, other.id);
	return { user, other, friendship };
};
