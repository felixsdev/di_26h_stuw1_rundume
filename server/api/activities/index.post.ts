// POST /api/activities → create an activity for the logged-in user
// Body: { name, description, mood_energy, mood_social, mood_adventure, categoryIds? }
// The checks live in server/utils/validateActivity.ts (shared with PATCH)

import { serverSupabaseServiceRole, serverSupabaseUser } from "#supabase/server";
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
	// v2 of the module returns JWT claims: the user id is `sub`
	const user = await serverSupabaseUser(event);
	if (!user) {
		throw createError({ statusCode: 401, statusMessage: "Please log in" });
	}

	// The secret key skips RLS: only write rows for the logged-in user
	const supabase = serverSupabaseServiceRole(event);
	const { categoryIds, ...fields } = await validateActivity(
		supabase,
		await readBody(event),
	);

	const { data: activity, error } = await supabase
		.from("activities")
		.insert({ ...fields, slug: toSlug(fields.name), user_id: user.sub })
		.select("id, name, slug, description, mood_energy, mood_social, mood_adventure")
		.single();

	if (error) throw dbError(error);

	// Optional: link the activity to categories so it shows up there too
	if (categoryIds.length > 0) {
		const { error: linkError } = await supabase
			.from("activities_has_categories")
			.insert(
				categoryIds.map((categoryId) => ({
					activity_id: activity.id,
					category_id: categoryId,
				})),
			);

		if (linkError) throw dbError(linkError);
	}

	return activity;
});
