// GET /api/categories → all categories

export default defineEventHandler(async (): Promise<CategorySummary[]> => {
	// Secret key: skips RLS, so only select public columns here
	const { data, error } = await supabase
		.from("categories")
		.select("id, name, slug, icon")
		.order("name");

	if (error) throw dbError(error);

	return data;
});
