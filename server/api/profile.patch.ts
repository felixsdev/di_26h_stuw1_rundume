// PATCH /api/profile → change the logged-in user's username
// Body: { username }

import { serverSupabaseServiceRole, serverSupabaseUser } from "#supabase/server";
import type { Tables } from "~~/app/types/database.types";

type Profile = Pick<Tables<"profiles">, "username">;

const badRequest = (statusMessage: string) =>
	createError({ statusCode: 400, statusMessage });

export default defineEventHandler(async (event): Promise<Profile> => {
	// The secret key skips RLS, so only ever update the logged-in user's own row
	const user = await serverSupabaseUser(event);
	if (!user) {
		throw createError({ statusCode: 401, statusMessage: "Please log in" });
	}

	const body = await readBody(event);
	// Checked here too, because requests can skip the frontend
	const username =
		typeof body?.username === "string"
			? removeEmoji(body.username).trim()
			: "";
	if (!username) throw badRequest("Username is required");
	if (username.length < USERNAME_MIN || username.length > USERNAME_MAX) {
		throw badRequest(
			`Username must be ${USERNAME_MIN} to ${USERNAME_MAX} characters`,
		);
	}
	if (!USERNAME_PATTERN.test(username)) {
		throw badRequest(
			"Username can only contain letters, numbers and _ . -",
		);
	}

	const supabase = serverSupabaseServiceRole(event);
	const { data, error } = await supabase
		.from("profiles")
		.update({ username })
		.eq("id", user.sub)
		.select("username")
		.maybeSingle();

	if (error) {
		// 23505 = unique violation (see the unique index in docs/RLS.sql)
		if (error.code === "23505") {
			throw createError({
				statusCode: 409,
				statusMessage: "This username is already taken",
			});
		}
		throw dbError(error);
	}

	if (!data) {
		throw createError({ statusCode: 404, statusMessage: "Profile not found" });
	}

	return data;
});
