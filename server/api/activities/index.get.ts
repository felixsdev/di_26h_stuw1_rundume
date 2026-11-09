// GET /api/activities → all activities

import { serverSupabaseServiceRole } from "#supabase/server";
import type { Tables } from "~~/app/types/database.types";

type Activity = Pick<Tables<"activities">, "id" | "name" | "slug">;

export default defineEventHandler(async (event): Promise<Activity[]> => {
	// Secret key: skips RLS, so only select public columns here
	const supabase = serverSupabaseServiceRole(event);
	const { data, error } = await supabase
		.from("activities")
		.select("id, name, slug")
		.order("name");

	if (error) throw dbError(error);

	return data ?? [];
});
