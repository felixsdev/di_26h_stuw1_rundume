// Returns the logged-in user's JWT claims (v2 of the module: the user id is
// `sub`), or null when nobody is signed in.
// A stale session cookie (expired, or the refresh token is already used or
// revoked) makes serverSupabaseUser() throw a 500. That counts as signed out
// too, as in the module's own SSR plugin
// Usage: const user = await currentUser(event);

import type { H3Event } from "h3";
import { serverSupabaseUser } from "#supabase/server";

export const currentUser = (event: H3Event) =>
	serverSupabaseUser(event).catch(() => null);
