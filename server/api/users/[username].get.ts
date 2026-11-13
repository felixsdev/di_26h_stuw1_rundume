// GET /api/users/:username → public profile of any user (username and likes).
// Only for logged-in users

export default defineEventHandler(async (event): Promise<Profile> => {
	await requireUser(event);

	// The router only matches this route with a username. Decoded, since
	// usernames can contain letters like "é", which arrive percent-encoded
	const username = getRouterParam(event, "username", { decode: true })!;

	// Secret key: skips RLS, so only select public columns here.
	// eq, not ilike: links use the stored name, and ilike treats "_" as a wildcard
	const { data, error } = await supabase
		.from("profiles")
		.select("username, likes")
		.eq("username", username)
		.maybeSingle();

	if (error) throw dbError(error);
	if (!data) throw createError({ status: 404, message: "User not found" });

	return data;
});
