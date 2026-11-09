// GET /api/categories → all categories

import { serverSupabaseServiceRole } from "#supabase/server";
import type { Tables } from "~~/app/types/database.types";

type Category = Pick<Tables<"categories">, "id" | "name" | "slug" | "icon">;

export default defineEventHandler(async (event): Promise<Category[]> => {
	// Secret key: skips RLS, so only select public columns here
	const supabase = serverSupabaseServiceRole(event);
	const { data, error } = await supabase
		.from("categories")
		.select("id, name, slug, icon")
		.order("name");

	if (error) throw dbError(error);

	return data ?? [];
});
