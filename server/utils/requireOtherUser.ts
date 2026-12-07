// For routes with a :username of someone else (direct chats, friends): the
// logged-in user and the other person. Anyone logged in can reach anyone,
// just not themselves.
// Throws 401, 404 (no such user) or 400 (own username, with ownKey: a
// translation key, server/utils/translate.ts).
// The photo keys stay here; callers turn them into a URL (toUserSummary)
// Usage:
//   const { user, other } = await requireOtherUser(event, "errors.messageYourself");
//   const profile = await requireProfileByUsername(event); // anyone, also oneself

import type { H3Event } from "h3";

// The profile of the route's :username (id, username, photo key), or a 404.
// No login check: callers run requireUser (or a helper built on it) first
export const requireProfileByUsername = async (event: H3Event) => {
	// The router only matches these routes with a username. Decoded, since
	// usernames can contain letters like "é" (like /api/users/:username)
	const username = getRouterParam(event, "username", { decode: true })!;

	// eq, not ilike: links use the stored name, and ilike treats "_" as a wildcard
	const { data, error } = await supabase
		.from("profiles")
		.select("id, username, photo_path, thumb_path")
		.eq("username", username)
		.maybeSingle();

	if (error) throw dbError(error);
	if (!data) throw await apiError(event, 404, "errors.userNotFound");
	return data;
};

export const requireOtherUser = async (event: H3Event, ownKey: string) => {
	const user = await requireUser(event);
	const other = await requireProfileByUsername(event);
	if (other.id === user.sub) {
		throw await apiError(event, 400, ownKey);
	}

	return { user, other };
};
