// PATCH /api/profile → change the logged-in user's username
// Body: { username }

export default defineEventHandler(async (event): Promise<Profile> => {
	// The secret key skips RLS, so only ever update the logged-in user's own row
	const user = await requireUser(event);

	const body = await readBody(event);
	const username = validateUsername(body?.username);

	const { data, error } = await supabase
		.from("profiles")
		.update({ username })
		.eq("id", user.sub)
		.select("username")
		.maybeSingle();

	if (error) {
		// 23505 = unique index on lower(username) (Supabase project), so
		// "Felix" and "felix" count as the same name
		if (error.code === "23505") {
			throw createError({
				status: 409,
				message: "This username is already taken",
			});
		}
		throw dbError(error);
	}
	if (!data) throw createError({ status: 404, message: "Profile not found" });

	return data;
});
