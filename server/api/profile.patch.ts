// PATCH /api/profile → change the logged-in user's username
// Body: { username }

export default defineEventHandler(async (event): Promise<Profile> => {
	// The secret key skips RLS, so only ever update the logged-in user's own row
	const user = await requireUser(event);

	const body = await readBody(event);
	// Validated on the server as well, since requests can bypass the frontend.
	// USERNAME_PATTERN rejects emoji.
	// NFC: an "é" typed as "e" + accent becomes one character, so the same
	// visible name is always stored the same way
	const username =
		typeof body?.username === "string"
			? body.username.normalize("NFC").trim()
			: "";
	if (!username)
		throw createError({ status: 400, message: "Username is required" });
	if (username.length < USERNAME_MIN || username.length > USERNAME_MAX) {
		throw createError({
			status: 400,
			message: `Username must be ${USERNAME_MIN} to ${USERNAME_MAX} characters`,
		});
	}
	if (!USERNAME_PATTERN.test(username)) {
		throw createError({
			status: 400,
			message: "Username can only contain letters, numbers and _ . -",
		});
	}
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
