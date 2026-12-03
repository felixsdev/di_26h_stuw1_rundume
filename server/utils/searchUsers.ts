// Profiles whose username contains the search, by name (at most
// USER_SEARCH_LIMIT), never the logged-in user. Used by GET /api/users (find
// friends) and GET /api/groups/:slug/invites (invite people).
// Too short a search (USER_SEARCH_MIN): none
// Usage: const users = await searchUsers(getQuery(event).search, user.sub);

const USER_SEARCH_LIMIT = 20;

export const searchUsers = async (search: unknown, userId: string) => {
	// Usernames only contain letters (with their accents and vowel signs:
	// \p{M}), numbers and _ . - (USERNAME_PATTERN), so everything else is
	// dropped (also the wildcards % and *). "_" is a wildcard in ilike, so it
	// is escaped
	const term = (typeof search === "string" ? search : "")
		.normalize("NFC")
		.trim()
		.replace(/[^\p{L}\p{M}\p{N}_.-]/gu, "")
		.replaceAll("_", "\\_");
	if (term.replaceAll("\\", "").length < USER_SEARCH_MIN) return [];

	const { data, error } = await supabase
		.from("profiles")
		.select("id, username, photo_path")
		.ilike("username", `%${term}%`)
		.neq("id", userId)
		.order("username")
		.limit(USER_SEARCH_LIMIT);

	if (error) throw dbError(error);
	return data;
};
