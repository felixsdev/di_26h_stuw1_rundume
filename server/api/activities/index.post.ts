// POST /api/activities → create an activity for the logged-in user
// Body: { name, description, mood_energy, mood_social, mood_adventure, categoryIds } (at least one category)
// The checks live in server/utils/validateActivity.ts (shared with PATCH)
// Response: 201, no body

import { serverSupabaseServiceRole } from "#supabase/server";

export default defineEventHandler(async (event) => {
	const user = await requireUser(event);
	const { categoryIds, ...fields } = validateActivity(await readBody(event));
	// So one account can't flood the public category pages
	await rateLimit(`create-activity:${user.sub}`, 10, 60 * 60);

	// The secret key skips RLS: only write rows for the logged-in user.
	// Database function (Supabase project): inserts the activity and its
	// category links in one transaction, so a failure leaves nothing behind
	const supabase = serverSupabaseServiceRole(event);
	const create = () =>
		supabase.rpc("create_activity", {
			p_user_id: user.sub,
			p_slug: toSlug(fields.name),
			p_name: fields.name,
			p_description: fields.description,
			p_mood_energy: fields.mood_energy,
			p_mood_social: fields.mood_social,
			p_mood_adventure: fields.mood_adventure,
			p_category_ids: categoryIds,
		});

	// 23505: the slug is taken (unique index on activities.slug), so try once
	// more with a new random suffix
	let { error } = await create();
	if (error?.code === "23505") ({ error } = await create());
	if (error) throw activityDbError(error);

	setResponseStatus(event, 201);
	return null;
});
