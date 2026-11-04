// GET /api/activities → all activities

import { supabase } from "~~/server/utils/supabase.js";

type Activity = {
	id: number;
	name: string;
	slug: string;
};

export default defineEventHandler(async (): Promise<Activity[]> => {
	const { data, error } = await supabase
		.from("activities")
		.select("id, name, slug")
		.order("name");

	if (error) {
		throw createError({ statusCode: 500, statusMessage: error.message });
	}

	return data ?? [];
});
