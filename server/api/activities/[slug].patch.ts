// PATCH /api/activities/:slug → update an activity the logged-in user owns
// Body: { name, description, mood_energy, mood_social, mood_adventure, max_participants, requires_approval, starts_at, ends_at, lat, lng, categoryIds } (at least one category)
// The checks live in server/utils/validateActivity.ts (shared with POST)
// The slug stays the same so existing links keep working
// Response: 204, no body

export default defineEventHandler(async (event) => {
	const user = await requireUser(event);
	// Before the body check, so a non-owner gets a 403 and never a 400
	const activity = await requireOwnActivity(event, user.sub);
	// Also before the body check: a started activity gets a 409, not a 400
	// about its (now past) start. The database checks again
	assertNotStarted(activity.starts_at);
	const { categoryIds, ...fields } = validateActivity(await readBody(event));

	// Database function (Supabase project): updates the row and replaces the
	// category links in one transaction, so a failure changes nothing
	const { error } = await supabase.rpc("update_activity", {
		p_id: activity.id,
		p_name: fields.name,
		p_description: fields.description,
		p_mood_energy: fields.mood_energy,
		p_mood_social: fields.mood_social,
		p_mood_adventure: fields.mood_adventure,
		p_requires_approval: fields.requires_approval,
		// Left out when null, so the database uses its default (no limit)
		p_max_participants: fields.max_participants ?? undefined,
		p_starts_at: fields.starts_at,
		// Left out when null, so the database stores no end
		p_ends_at: fields.ends_at ?? undefined,
		// Left out when null, so the database stores no location
		p_lat: fields.lat ?? undefined,
		p_lng: fields.lng ?? undefined,
		p_category_ids: categoryIds,
	});

	if (error) throw activityDbError(error);

	return null;
});
