// For routes with a :username of someone else (direct chats, friends): the
// logged-in user and the other person. Anyone logged in can reach anyone,
// just not themselves.
// Throws 401, 404 (no such user) or 400 (own username, with ownKey: a
// translation key, server/utils/translate.ts).
// The photo keys stay here; callers turn them into a URL (toUserSummary)
// Usage:
//   const { user, me, other } = await requireOtherUser(event, "errors.messageYourself");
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

// me: the logged-in user's own username (chats tell own messages apart),
// loaded in the same query as the other person
export const requireOtherUser = async (event: H3Event, ownKey: string) => {
	const user = await requireUser(event);
	const username = getRouterParam(event, "username", { decode: true })!;

	// Both profiles at once. Quoted: usernames may contain "." (and only
	// letters, numbers and _ . -, no quotes or commas: USERNAME_PATTERN);
	// the id is a uuid from the verified login
	const { data, error } = await supabase
		.from("profiles")
		.select("id, username, photo_path, thumb_path")
		.or(`username.eq."${username}",id.eq.${user.sub}`);
	if (error) throw dbError(error);

	const other = data.find((row) => row.username === username);
	if (!other) throw await apiError(event, 404, "errors.userNotFound");
	if (other.id === user.sub) {
		throw await apiError(event, 400, ownKey);
	}
	const me = data.find((row) => row.id === user.sub)?.username ?? "";

	return { user, me, other };
};
