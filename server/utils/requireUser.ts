import type { H3Event } from "h3";
import { serverSupabaseUser } from "#supabase/server";

// Returns the logged-in user's JWT claims (v2 of the module: the user id is
// `sub`), or null when nobody is signed in.
// A stale session cookie (expired, or the refresh token is already used or
// revoked) makes serverSupabaseUser() throw a 500. That counts as signed out
// too, as in the module's own SSR plugin
// Usage: const user = await currentUser(event);
export const currentUser = (event: H3Event) =>
	serverSupabaseUser(event).catch(() => null);

// Same, but throws a 401 when nobody is signed in. Each route still calls it
// itself, so every route does its own auth check
// Usage: const user = await requireUser(event);
export const requireUser = async (event: H3Event) => {
	const user = await currentUser(event);
	if (!user) throw createError({ status: 401, message: "Please sign in." });
	return user;
};
