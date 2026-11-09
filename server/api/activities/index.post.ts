// POST /api/activities → create an activity for the logged-in user
// Body: { name, description, mood_energy, mood_social, mood_adventure, categoryIds } (at least one category)
// The checks live in server/utils/validateActivity.ts (shared with PATCH)

import { serverSupabaseServiceRole } from "#supabase/server";
import type { Tables } from "~~/app/types/database.types";

type Activity = Pick<
	Tables<"activities">,
	| "id"
	| "name"
	| "slug"
	| "description"
	| "mood_energy"
	| "mood_social"
	| "mood_adventure"
>;

export default defineEventHandler(async (event): Promise<Activity> => {
	const user = await requireUser(event);

	// The secret key skips RLS: only write rows for the logged-in user
	const supabase = serverSupabaseServiceRole(event);
	const { categoryIds, ...fields } = await validateActivity(
		supabase,
		await readBody(event),
	);

	// Database function (Supabase project): inserts the activity and its category
	// links in one transaction, so a failure leaves nothing behind
	const { data: activity, error } = await supabase
		.rpc("create_activity", {
			p_user_id: user.sub,
			p_slug: toSlug(fields.name),
			p_name: fields.name,
			p_description: fields.description,
			p_mood_energy: fields.mood_energy,
			p_mood_social: fields.mood_social,
			p_mood_adventure: fields.mood_adventure,
			p_category_ids: categoryIds,
		})
		.select("id, name, slug, description, mood_energy, mood_social, mood_adventure")
		.single();

	if (error) throw dbError(error);

	return activity;
});
