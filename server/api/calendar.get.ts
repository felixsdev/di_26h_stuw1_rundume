// GET /api/calendar → activities created by the logged-in user

import { serverSupabaseServiceRole, serverSupabaseUser } from "#supabase/server";
import type { Tables } from "~~/app/types/database.types";

type Activity = Pick<Tables<"activities">, "id" | "name" | "slug">;

export default defineEventHandler(async (event): Promise<Activity[]> => {
	// v2 of the module returns JWT claims: the user id is `sub`
	const user = await serverSupabaseUser(event);
	if (!user) {
		throw createError({ statusCode: 401, statusMessage: "Please log in" });
	}

	const supabase = serverSupabaseServiceRole(event);
	const { data, error } = await supabase
		.from("activities")
		.select("id, name, slug")
		.eq("user_id", user.sub)
		.order("created_at", { ascending: false });

	if (error) throw dbError(error);

	return data ?? [];
});
