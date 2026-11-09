// GET /api/categories → all categories

import { serverSupabaseServiceRole } from "#supabase/server";

type Category = {
	id: string;
	name: string;
	slug: string;
	icon: string | null;
};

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
