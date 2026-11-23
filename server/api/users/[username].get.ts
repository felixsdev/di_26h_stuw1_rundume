// GET /api/users/:username → public profile of any user (username and likes).
// Only for logged-in users

export default defineEventHandler(async (event): Promise<Profile> => {
	// The router only matches this route with a username. Decoded, since
	// usernames can contain letters like "é", which arrive percent-encoded
	const username = getRouterParam(event, "username", { decode: true })!;

	// Secret key: skips RLS, so only select public columns here.
	// eq, not ilike: links use the stored name, and ilike treats "_" as a wildcard.
	// Independent of each other, so both run at the same time. A 401 from
	// requireUser rejects the whole Promise.all, so no data goes out without login
	const [, { data, error }] = await Promise.all([
		requireUser(event),
		supabase
			.from("profiles")
			.select("username, likes")
			.eq("username", username)
			.maybeSingle(),
	]);

	if (error) throw dbError(error);
	if (!data) throw createError({ status: 404, message: "User not found" });

	return data;
});
