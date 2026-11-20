// GET /api/categories → all categories, each with how many of its activities
// haven't started yet (upcoming)

export default defineEventHandler(async (): Promise<CategoryWithCount[]> => {
	// Secret key: skips RLS, so only select public columns here
	const { data, error } = await supabase
		.from("categories")
		.select(
			"id, name, slug, icon, activities_has_categories(activities(starts_at))",
		)
		.order("name");

	if (error) throw dbError(error);

	// Counted here rather than in the query, like in [slug].get.ts.
	// Each join row points to exactly one activity (many-to-one)
	const now = Date.now();
	return data.map(({ activities_has_categories, ...category }) => ({
		...category,
		upcoming: activities_has_categories.filter(
			(row) => Date.parse(row.activities.starts_at) > now,
		).length,
	}));
});
