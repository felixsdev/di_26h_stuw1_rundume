// GET /api/activities/:slug → one activity, with its owner, moods and categories

import { serverSupabaseServiceRole, serverSupabaseUser } from "#supabase/server";
import type { Tables } from "~~/app/types/database.types";

type Category = Pick<Tables<"categories">, "id" | "name" | "slug" | "icon">;

type Activity = Pick<
	Tables<"activities">,
	| "id"
	| "name"
	| "slug"
	| "description"
	| "mood_energy"
	| "mood_social"
	| "mood_adventure"
	| "created_at"
> & {
	// True if the logged-in user created it (the owner id itself is not sent)
	isOwner: boolean;
	categories: Category[];
	// Kept for the edit form, which only needs the ids
	categoryIds: string[];
};

export default defineEventHandler(async (event): Promise<Activity> => {
	const slug = getRouterParam(event, "slug");
	if (!slug) throw createError({ statusCode: 400, statusMessage: "Missing slug" });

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
		(row) => row.categories,
	);
	return {
		...activity,
		isOwner: !!user && user.sub === user_id,
		categories,
		categoryIds: categories.map((category) => category.id),
	};
});
