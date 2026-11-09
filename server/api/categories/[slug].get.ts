// GET /api/categories/:slug → one category, with all its activities

import { serverSupabaseServiceRole } from "#supabase/server";
import type { Tables } from "~~/app/types/database.types";

type Activity = Pick<Tables<"activities">, "id" | "name" | "slug">;

type Category = Pick<Tables<"categories">, "id" | "name" | "slug" | "icon"> & {
	activities: Activity[];
};

export default defineEventHandler(async (event): Promise<Category> => {
	const slug = getRouterParam(event, "slug");
	if (!slug) throw createError({ statusCode: 400, statusMessage: "Missing slug" });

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

	if (!data) {
		throw createError({ statusCode: 404, statusMessage: "Category not found" });
	}

	// The join table wraps each activity: [{ activities: {...} }] → [{...}]
	return {
		id: data.id,
		name: data.name,
		slug: data.slug,
		icon: data.icon,
		// Each join row points to exactly one activity (many-to-one)
		activities: data.activities_has_categories.map(
			(row) => row.activities,
		),
	};
});
