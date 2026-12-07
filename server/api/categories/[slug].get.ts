// GET /api/categories/:slug → one category, with its activities that haven't
// started yet, soonest first. Each activity lists all its categories (for the
// filter chips on the page) and its location (header filter).
// Logged in, each activity also says how the user relates to it (status tag)

type Category = CategorySummary & {
	activities: CategoryActivity[];
};

export default defineEventHandler(async (event): Promise<Category> => {
	// The router only matches this route with a slug
	const slug = getRouterParam(event, "slug")!;

	// Secret key: skips RLS, so only send public columns (withParticipation
	// drops user_id).
	// Independent of each other, so both run at the same time.
	// Only activities that haven't started (!inner drops the links to the
	// others), so past ones are never loaded
	const now = new Date().toISOString();
	// The viewer's groups (members-only activities) as soon as the login is
	// known, at the same time as the main query
	const viewer = currentUser(event);
	const [user, groups, { data, error }] = await Promise.all([
		viewer,
		viewer.then((user) => memberGroupIds(user?.sub ?? null)),
		supabase
			.from("categories")
			.select(
				"id, name, slug, icon, activities_has_categories(activities!inner(id, name, slug, user_id, max_participants, starts_at, ends_at, photo_path, thumb_path, icon, lat, lng, group_id, members_only, activity_participants(count), activities_has_categories(categories(id, name, slug, icon))))",
			)
			.eq("slug", slug)
			.gt("activities_has_categories.activities.starts_at", now)
			.eq(
				"activities_has_categories.activities.activity_participants.status",
				"accepted",
			)
			.maybeSingle(),
	]);

	if (error) throw dbError(error);
	if (!data) throw await apiError(event, 404, "errors.categoryNotFound");

	// The join table wraps each activity: [{ activities: {...} }] → [{...}]
	const { activities_has_categories, ...category } = data;
	// Each join row points to exactly one activity (many-to-one).
	// Members-only activities only for their group's members (they depend
	// on the viewer, so filtered here)
	const upcoming = activities_has_categories
		.map((row) => row.activities)
		.filter(isUpcomingAndVisible(groups))
		.sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
	const summaries = await withParticipation(upcoming, user?.sub ?? null);
	return {
		...category,
		// Same order as upcoming. Categories unwrapped like above
		activities: summaries.map((summary, index) => ({
			...summary,
			// For the header filter's distance
			lat: upcoming[index]!.lat,
			lng: upcoming[index]!.lng,
			categories: upcoming[index]!.activities_has_categories.map(
				(row) => row.categories,
			),
		})),
	};
});
