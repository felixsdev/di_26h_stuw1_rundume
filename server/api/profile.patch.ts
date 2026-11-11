// PATCH /api/profile → change the logged-in user's username
// Body: { username }

import { serverSupabaseServiceRole } from "#supabase/server";

export default defineEventHandler(async (event): Promise<Profile> => {
	// The secret key skips RLS, so only ever update the logged-in user's own row
	const user = await requireUser(event);

	const body = await readBody(event);
	// Checked here too, because requests can skip the frontend. Emoji are
	// removed, as in activities (the field removes them while typing).
	// NFC: an "é" typed as "e" + accent becomes one character, so the same
	// visible name is always stored the same way
	const username =
		typeof body?.username === "string"
			? removeEmoji(body.username).normalize("NFC").trim()
			: "";
	if (!username) throw httpError(400, "Username is required");
	if (username.length < USERNAME_MIN || username.length > USERNAME_MAX) {
		throw httpError(
			400,
			`Username must be ${USERNAME_MIN} to ${USERNAME_MAX} characters`,
		);
	}
	if (!USERNAME_PATTERN.test(username)) {
		throw httpError(
			400,
			"Username can only contain letters, numbers and _ . -",
		);
	}
	await rateLimit(`change-username:${user.sub}`, 5, 60 * 60);

	const supabase = serverSupabaseServiceRole(event);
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
			throw httpError(409, "This username is already taken");
		}
		throw dbError(error);
	}
	if (!data) throw httpError(404, "Profile not found");

	return data;
});
