// Returns the logged-in user's JWT claims (v2 of the module: the user id is
// `sub`) or throws a 401. Each route still calls it itself, so every route
// does its own auth check
// Usage: const user = await requireUser(event);

import type { H3Event } from "h3";
import { serverSupabaseUser } from "#supabase/server";

export const requireUser = async (event: H3Event) => {
	const user = await serverSupabaseUser(event);
	if (!user) {
		throw createError({ statusCode: 401, statusMessage: "Please log in" });
	}
	return user;
};
