// GET /api/categories/:slug → one category, with all its activities

import { supabase } from "~~/server/utils/supabase.js";

type Activity = {
	id: number;
	name: string;
	slug: string;
};

type Category = {
	id: number;
	name: string;
	slug: string;
	activities: Activity[];
};

export default defineEventHandler(async (event): Promise<Category> => {
	const slug = getRouterParam(event, "slug");

	const { data, error } = await supabase
		.from("categories")
		.select(
			"id, name, slug, activities_has_categories(activities(id, name, slug))",
		)
		.eq("slug", slug)
		.maybeSingle();

	if (error) {
		throw createError({ statusCode: 500, statusMessage: error.message });
	}

	if (!data) {
		throw createError({ statusCode: 404, statusMessage: "Category not found" });
	}

	// The join table wraps each activity: [{ activities: {...} }] → [{...}]
	return {
		id: data.id,
		name: data.name,
		slug: data.slug,
		// Each join row points to exactly one activity (many-to-one)
		activities: data.activities_has_categories.map(
			(row) => row.activities as unknown as Activity,
		),
	};
});
