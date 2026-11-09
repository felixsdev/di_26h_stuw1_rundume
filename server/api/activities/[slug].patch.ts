// PATCH /api/activities/:slug → update an activity the logged-in user owns
// Body: { name, description, mood_energy, mood_social, mood_adventure, categoryIds } (at least one category)
// The checks live in server/utils/validateActivity.ts (shared with POST)
// The slug stays the same so existing links keep working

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

	const supabase = serverSupabaseServiceRole(event);
	const slug = getRouterParam(event, "slug");
	if (!slug) throw createError({ statusCode: 400, statusMessage: "Missing slug" });
	const { categoryIds, ...fields } = await validateActivity(
		supabase,
		await readBody(event),
	);

	// The secret key skips RLS, so the ownership check has to happen here
	const { data: existing, error: findError } = await supabase
		.from("activities")
		.select("id, user_id")
		.eq("slug", slug)
		.maybeSingle();

	if (findError) throw dbError(findError);
	if (!existing) {
		throw createError({ statusCode: 404, statusMessage: "Activity not found" });
	}
	if (existing.user_id !== user.sub) {
		throw createError({
			statusCode: 403,
			statusMessage: "You can only edit your own activities",
		});
	}

	// Database function (Supabase project): updates the row and replaces the
	// category links in one transaction, so a failure changes nothing
	const { data: activity, error } = await supabase
		.rpc("update_activity", {
			p_id: existing.id,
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
