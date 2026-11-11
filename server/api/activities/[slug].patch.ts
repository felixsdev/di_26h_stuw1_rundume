// PATCH /api/activities/:slug → update an activity the logged-in user owns
// Body: { name, description, mood_energy, mood_social, mood_adventure, categoryIds } (at least one category)
// The checks live in server/utils/validateActivity.ts (shared with POST)
// The slug stays the same so existing links keep working
// Response: 204, no body

import { serverSupabaseServiceRole } from "#supabase/server";

export default defineEventHandler(async (event) => {
	const user = await requireUser(event);
	// Before the body check, so a non-owner gets a 403 and never a 400
	const activity = await requireOwnActivity(event, user.sub);
	const { categoryIds, ...fields } = validateActivity(await readBody(event));

	// Database function (Supabase project): updates the row and replaces the
	// category links in one transaction, so a failure changes nothing
	const { error } = await serverSupabaseServiceRole(event).rpc(
		"update_activity",
		{
			p_id: activity.id,
			p_name: fields.name,
			p_description: fields.description,
			p_mood_energy: fields.mood_energy,
			p_mood_social: fields.mood_social,
			p_mood_adventure: fields.mood_adventure,
			p_category_ids: categoryIds,
		},
	);

	if (error) throw activityDbError(error);

	return null;
});
