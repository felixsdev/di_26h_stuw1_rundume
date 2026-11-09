// GET /api/activities/:slug → one activity, with its owner, moods and categories

import { serverSupabaseServiceRole, serverSupabaseUser } from "#supabase/server";

type Category = {
	id: string;
	name: string;
	slug: string;
	icon: string | null;
};

type Activity = {
	id: string;
	name: string;
	slug: string;
	description: string;
	mood_energy: number;
	mood_social: number;
	mood_adventure: number;
	created_at: string;
	// True if the logged-in user created it (the owner id itself is not sent)
	isOwner: boolean;
	categories: Category[];
	// Kept for the edit form, which only needs the ids
	categoryIds: string[];
};

export default defineEventHandler(async (event): Promise<Activity> => {
	const slug = getRouterParam(event, "slug");

	// Secret key: skips RLS, so only select public columns here
	const supabase = serverSupabaseServiceRole(event);
	const user = await serverSupabaseUser(event);
	const { data, error } = await supabase
		.from("activities")
		.select(
			"id, name, slug, description, mood_energy, mood_social, mood_adventure, created_at, user_id, activities_has_categories(categories(id, name, slug, icon))",
		)
		.eq("slug", slug)
		.maybeSingle();

	if (error) throw dbError(error);

	if (!data) {
		throw createError({ statusCode: 404, statusMessage: "Activity not found" });
	}

	// The join table wraps each category: [{ categories: {...} }] → [{...}]
	const { activities_has_categories, user_id, ...activity } = data;
	// Each join row points to exactly one category (many-to-one)
	const categories = activities_has_categories.map(
		(row) => row.categories as unknown as Category,
	);
	return {
		...activity,
		isOwner: !!user && user.sub === user_id,
		categories,
		categoryIds: categories.map((category) => category.id),
	};
});
