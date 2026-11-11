// Returns the logged-in user's JWT claims (the user id is `sub`) or throws a
// 401. Each route still calls it itself, so every route does its own auth check
// Usage: const user = await requireUser(event);

import type { H3Event } from "h3";

export const requireUser = async (event: H3Event) => {
	const user = await currentUser(event);
	if (!user) throw httpError(401, "Please log in");
	return user;
};
