// GET /api/categories → all categories

import { serverSupabaseServiceRole } from "#supabase/server";

export default defineEventHandler(async (event): Promise<CategorySummary[]> => {
	// Secret key: skips RLS, so only select public columns here
	const supabase = serverSupabaseServiceRole(event);
	const { data, error } = await supabase
		.from("categories")
		.select("id, name, slug, icon")
		.order("name");

	if (error) throw dbError(error);

	return data ?? [];
});
