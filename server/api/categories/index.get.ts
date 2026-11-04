// GET /api/categories → all categories

import { supabase } from "~~/server/utils/supabase.js";

type Category = {
	id: number;
	name: string;
	slug: string;
};

export default defineEventHandler(async (): Promise<Category[]> => {
	const { data, error } = await supabase
		.from("categories")
		.select("id, name, slug")
		.order("name");

	if (error) {
		throw createError({ statusCode: 500, statusMessage: error.message });
	}

	return data ?? [];
});
