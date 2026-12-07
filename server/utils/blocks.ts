// Blocks (blocks: one row per blocker and blocked person, RLS on without
// policies). A block works both ways: neither can message, ask to be friends
// or invite the other, and they don't find each other in the user search or
// the direct chat list. Profiles stay reachable by link, so a block can be
// undone. Activities and groups are not affected: joining one with someone
// the user blocked only warns them first (blocked on the activity and group
// pages).
// The other person never learns who blocked whom: the error is neutral
// (errors.blocked), and profiles and that warning only say whom the viewer
// blocked.
// Usage:
//   const ids = await blockedIds(user.sub);
//   await assertNotBlocked(event, user.sub, other.id);
//   const blocked = await hasBlocked(user.sub, other.id);
//   const mine = await blockedAmong(user.sub, memberIds);

import type { H3Event } from "h3";

// Everyone the user blocked or was blocked by
export const blockedIds = async (userId: string) => {
	const { data, error } = await supabase
		.from("blocks")
		.select("blocker_id, blocked_id")
		.or(`blocker_id.eq.${userId},blocked_id.eq.${userId}`);
	if (error) throw dbError(error);
	return new Set(
		data.map((row) =>
			row.blocker_id === userId ? row.blocked_id : row.blocker_id,
		),
	);
};

// Whether blocker blocked blocked (one direction)
export const hasBlocked = async (blocker: string, blocked: string) => {
	const { data, error } = await supabase
		.from("blocks")
		.select("blocker_id")
		.match({ blocker_id: blocker, blocked_id: blocked })
		.maybeSingle();
	if (error) throw dbError(error);
	return !!data;
};

// Which of these people the user blocked (one direction: never who blocked
// them, so the warning doesn't tell)
export const blockedAmong = async (blocker: string, ids: string[]) => {
	if (ids.length === 0) return new Set<string>();
	const { data, error } = await supabase
		.from("blocks")
		.select("blocked_id")
		.eq("blocker_id", blocker)
		.in("blocked_id", ids);
	if (error) throw dbError(error);
	return new Set(data.map((row) => row.blocked_id));
};

// Throws a 403 when either of the two blocked the other. Both ids come from
// the session or the database (uuids), so they are safe in the or() filter
export const assertNotBlocked = async (
	event: H3Event,
	a: string,
	b: string,
) => {
	const { count, error } = await supabase
		.from("blocks")
		.select("blocker_id", { count: "exact", head: true })
		.or(
			`and(blocker_id.eq.${a},blocked_id.eq.${b}),and(blocker_id.eq.${b},blocked_id.eq.${a})`,
		);
	if (error) throw dbError(error);
	if (count) throw await apiError(event, 403, "errors.blocked");
};
