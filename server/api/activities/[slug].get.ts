// GET /api/activities/:slug → one activity: its moods, its categories, and
// whether the logged-in user owns it

import { serverSupabaseServiceRole } from "#supabase/server";

type Activity = Pick<
	Tables<"activities">,
	"name" | "slug" | "description" | MoodKey
> & {
	// True if the logged-in user created it (the owner id itself is not sent)
	isOwner: boolean;
	categories: CategorySummary[];
};

export default defineEventHandler(async (event): Promise<Activity> => {
	// The router only matches this route with a slug
	const slug = getRouterParam(event, "slug")!;

	// Secret key: skips RLS, so only select public columns here
	const supabase = serverSupabaseServiceRole(event);
	// Independent of each other, so both run at the same time
	const [user, { data, error }] = await Promise.all([
		currentUser(event),
		supabase
			.from("activities")
			.select(
				"name, slug, description, mood_energy, mood_social, mood_adventure, user_id, activities_has_categories(categories(id, name, slug, icon))",
			)
			.eq("slug", slug)
			.maybeSingle(),
	]);

	if (error) throw dbError(error);
	if (!data) throw httpError(404, "Activity not found");

	// The join table wraps each category: [{ categories: {...} }] → [{...}]
	const { activities_has_categories, user_id, ...activity } = data;
	return {
		...activity,
		isOwner: !!user && user.sub === user_id,
		// Each join row points to exactly one category (many-to-one)
		categories: activities_has_categories.map((row) => row.categories),
	};
});
