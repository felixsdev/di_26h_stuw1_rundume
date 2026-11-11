// GET /api/categories/:slug → one category, with all its activities

import { serverSupabaseServiceRole } from "#supabase/server";

type Category = CategorySummary & {
	activities: ActivitySummary[];
};

export default defineEventHandler(async (event): Promise<Category> => {
	// The router only matches this route with a slug
	const slug = getRouterParam(event, "slug")!;

	// Secret key: skips RLS, so only select public columns here
	const supabase = serverSupabaseServiceRole(event);
	const { data, error } = await supabase
		.from("categories")
		.select(
			"id, name, slug, icon, activities_has_categories(activities(id, name, slug))",
		)
		.eq("slug", slug)
		.maybeSingle();

	if (error) throw dbError(error);
	if (!data) throw httpError(404, "Category not found");

	// The join table wraps each activity: [{ activities: {...} }] → [{...}]
	const { activities_has_categories, ...category } = data;
	return {
		...category,
		// Each join row points to exactly one activity (many-to-one)
		activities: activities_has_categories.map((row) => row.activities),
	};
});
