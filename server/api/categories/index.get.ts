// GET /api/categories → all categories (the app sorts them by their
// translated name), each with its activities that haven't started yet
// (upcoming): only their start and location, so /categories can count the
// ones matching the header filters. Members-only activities only count for
// their group's members

export default defineEventHandler(
	async (event): Promise<CategoryWithActivities[]> => {
		// Secret key: skips RLS, so only select public columns here.
		// Only activities that haven't started: !inner drops the links to
		// the others, so past ones are never loaded (categories without any
		// stay, with an empty list)
		const now = new Date().toISOString();
		const [user, { data, error }] = await Promise.all([
			currentUser(event),
			supabase
				.from("categories")
				.select(
					"id, name, slug, icon, activities_has_categories(activities!inner(starts_at, lat, lng, group_id, members_only))",
				)
				.gt("activities_has_categories.activities.starts_at", now),
		]);

		if (error) throw dbError(error);
		const groups = await memberGroupIds(user?.sub ?? null);

		// Members-only ones are filtered here (they depend on the viewer).
		// Each join row points to exactly one activity (many-to-one)
		const visible = isUpcomingAndVisible(groups);
		return data.map(({ activities_has_categories, ...category }) => ({
			...category,
			activities: activities_has_categories
				.map((row) => row.activities)
				.filter(visible)
				.map(({ starts_at, lat, lng }) => ({ starts_at, lat, lng })),
		}));
	},
);
