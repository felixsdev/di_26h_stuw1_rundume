// PATCH /api/activities/:slug → update an activity the logged-in user owns
// Body: { name, description, mood_energy, mood_social, mood_adventure, categoryIds } (at least one category)
// The checks live in server/utils/validateActivity.ts (shared with POST)
// The slug stays the same so existing links keep working
// Response: 204, no body

import { serverSupabaseServiceRole } from "#supabase/server";

export default defineEventHandler(async (event) => {
	const user = await requireUser(event);

	const supabase = serverSupabaseServiceRole(event);
	// The router only matches this route with a slug
	const slug = getRouterParam(event, "slug")!;

	// The secret key skips RLS, so the ownership check has to happen here.
	// Before the body check, so a non-owner gets a 403 and never a 400
	const { data: existing, error: findError } = await supabase
		.from("activities")
		.select("id, user_id")
		.eq("slug", slug)
		.maybeSingle();

	if (findError) throw dbError(findError);
	if (!existing) throw httpError(404, "Activity not found");
	if (existing.user_id !== user.sub) {
		throw httpError(403, "You can only edit your own activities");
	}

	const { categoryIds, ...fields } = validateActivity(await readBody(event));

	// Database function (Supabase project): updates the row and replaces the
	// category links in one transaction, so a failure changes nothing
	const { error } = await supabase.rpc("update_activity", {
		p_id: existing.id,
		p_name: fields.name,
		p_description: fields.description,
		p_mood_energy: fields.mood_energy,
		p_mood_social: fields.mood_social,
		p_mood_adventure: fields.mood_adventure,
		p_category_ids: categoryIds,
	});

	if (error) throw activityDbError(error);

	return null;
});
