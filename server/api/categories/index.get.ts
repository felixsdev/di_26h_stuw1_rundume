// GET /api/categories → all categories, each with its activities that haven't
// started yet (upcoming): only their start and location, so /categories can
// count the ones matching the header filters. Members-only activities only
// count for their group's members

export default defineEventHandler(
	async (event): Promise<CategoryWithActivities[]> => {
		// Secret key: skips RLS, so only select public columns here
		const [user, { data, error }] = await Promise.all([
			currentUser(event),
			supabase
				.from("categories")
				.select(
					"id, name, slug, icon, activities_has_categories(activities(starts_at, lat, lng, group_id, members_only))",
				)
				.order("name"),
		]);

		if (error) throw dbError(error);
		const groups = await memberGroupIds(user?.sub ?? null);

		// Filtered here rather than in the query, like in [slug].get.ts.
		// Each join row points to exactly one activity (many-to-one)
		const now = Date.now();
		return data.map(({ activities_has_categories, ...category }) => ({
			...category,
			activities: activities_has_categories
				.map((row) => row.activities)
				.filter(
					(activity) =>
						Date.parse(activity.starts_at) > now &&
						canSeeActivity(activity, groups),
				)
				.map(({ starts_at, lat, lng }) => ({ starts_at, lat, lng })),
		}));
	},
);
