// GET /api/activities → all activities

import { serverSupabaseServiceRole } from "#supabase/server";

type Activity = {
	id: string;
	name: string;
	slug: string;
};

export default defineEventHandler(async (event): Promise<Activity[]> => {
	// Secret key: skips RLS, so only select public columns here
	const supabase = serverSupabaseServiceRole(event);
	const { data, error } = await supabase
		.from("activities")
		.select("id, name, slug")
		.order("name");

	if (error) throw dbError(error);

	return data ?? [];
});
