// GET /api/categories → all categories, each with its activities that haven't
// started yet (upcoming): only their start and location, so /categories can
// count the ones matching the header filters

export default defineEventHandler(
	async (): Promise<CategoryWithActivities[]> => {
		// Secret key: skips RLS, so only select public columns here
		const { data, error } = await supabase
			.from("categories")
			.select(
				"id, name, slug, icon, activities_has_categories(activities(starts_at, lat, lng))",
			)
			.order("name");

		if (error) throw dbError(error);

		// Filtered here rather than in the query, like in [slug].get.ts.
		// Each join row points to exactly one activity (many-to-one)
		const now = Date.now();
		return data.map(({ activities_has_categories, ...category }) => ({
			...category,
			activities: activities_has_categories
				.map((row) => row.activities)
				.filter((activity) => Date.parse(activity.starts_at) > now),
		}));
	},
);
