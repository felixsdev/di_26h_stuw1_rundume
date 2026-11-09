// GET /api/calendar → activities created by the logged-in user

import { serverSupabaseServiceRole } from "#supabase/server";
import type { Tables } from "~~/app/types/database.types";

type Activity = Pick<Tables<"activities">, "id" | "name" | "slug">;

export default defineEventHandler(async (event): Promise<Activity[]> => {
	const user = await requireUser(event);

	const supabase = serverSupabaseServiceRole(event);
	const { data, error } = await supabase
		.from("activities")
		.select("id, name, slug")
		.eq("user_id", user.sub)
		.order("created_at", { ascending: false });

	if (error) throw dbError(error);

	return data ?? [];
});
