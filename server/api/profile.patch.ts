// PATCH /api/profile → change the logged-in user's username and/or likes
// Body: { username?, likes? } (at least one)

export default defineEventHandler(async (event): Promise<Profile> => {
	// The secret key skips RLS, so only ever update the logged-in user's own row
	const user = await requireUser(event);

	const body = await readBody(event);
	// Only the fields that were sent are validated and changed
	const changes: { username?: string; likes?: string[] } = {};
	if (body?.username !== undefined)
		changes.username = validateUsername(body.username);
	if (body?.likes !== undefined) changes.likes = validateLikes(body.likes);
	if (!Object.keys(changes).length) {
		throw createError({
			status: 400,
			message: "Send a username or likes to change",
		});
	}

	const { data, error } = await supabase
		.from("profiles")
		.update(changes)
		.eq("id", user.sub)
		.select("username, likes")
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
