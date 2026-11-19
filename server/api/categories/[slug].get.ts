// GET /api/categories/:slug → one category, with its activities that haven't
// started yet, soonest first.
// Logged in, each activity also says how the user relates to it (status tag)

type Category = CategorySummary & {
	activities: ActivitySummary[];
};

export default defineEventHandler(async (event): Promise<Category> => {
	// The router only matches this route with a slug
	const slug = getRouterParam(event, "slug")!;

	// Secret key: skips RLS, so only send public columns (withParticipation
	// drops user_id and max_participants).
	// Independent of each other, so both run at the same time
	const [user, { data, error }] = await Promise.all([
		currentUser(event),
		supabase
			.from("categories")
			.select(
				"id, name, slug, icon, activities_has_categories(activities(id, name, slug, user_id, max_participants, starts_at, ends_at))",
			)
			.eq("slug", slug)
			.maybeSingle(),
	]);

	if (error) throw dbError(error);
	if (!data) throw createError({ status: 404, message: "Category not found" });

	// The join table wraps each activity: [{ activities: {...} }] → [{...}]
	const { activities_has_categories, ...category } = data;
	// Each join row points to exactly one activity (many-to-one).
	// Filtered here rather than in the nested select, which keeps the query simple
	const now = Date.now();
	const upcoming = activities_has_categories
		.map((row) => row.activities)
		.filter((activity) => Date.parse(activity.starts_at) > now)
		.sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
	return {
		...category,
		activities: await withParticipation(upcoming, user?.sub ?? null),
	};
});
