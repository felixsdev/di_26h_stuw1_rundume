// For routes with a :username of someone else (direct chats, friends): the
// logged-in user and the other person. Anyone logged in can reach anyone,
// just not themselves.
// Throws 401, 404 (no such user) or 400 (own username, with ownKey: a
// translation key, server/utils/translate.ts).
// The photo key stays here; callers turn it into a URL (photoUrl)
// Usage: const { user, other } = await requireOtherUser(event, "errors.messageYourself");

import type { H3Event } from "h3";

export const requireOtherUser = async (event: H3Event, ownKey: string) => {
	const user = await requireUser(event);
	// The router only matches these routes with a username. Decoded, since
	// usernames can contain letters like "é" (like /api/users/:username)
	const username = getRouterParam(event, "username", { decode: true })!;

	// eq, not ilike: links use the stored name, and ilike treats "_" as a wildcard
	const { data: other, error } = await supabase
		.from("profiles")
		.select("id, username, photo_path")
		.eq("username", username)
		.maybeSingle();

	if (error) throw dbError(error);
	if (!other) throw await apiError(event, 404, "errors.userNotFound");
	if (other.id === user.sub) {
		throw await apiError(event, 400, ownKey);
	}

	return { user, other };
};
