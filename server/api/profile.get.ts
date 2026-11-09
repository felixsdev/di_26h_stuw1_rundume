// GET /api/profile → profile of the logged-in user

import { serverSupabaseServiceRole } from "#supabase/server";
import type { Tables } from "~~/app/types/database.types";

type Profile = Pick<Tables<"profiles">, "username">;

export default defineEventHandler(async (event): Promise<Profile> => {
	// The secret key skips RLS, so only ever read the logged-in user's own row
	const user = await requireUser(event);

	const supabase = serverSupabaseServiceRole(event);
	const { data, error } = await supabase
		.from("profiles")
		.select("username")
		.eq("id", user.sub)
		.maybeSingle();

	if (error) throw dbError(error);

	if (!data) {
		throw createError({ statusCode: 404, statusMessage: "Profile not found" });
	}

	return data;
});
