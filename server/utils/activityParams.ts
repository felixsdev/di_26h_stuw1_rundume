// Turns the checked activity fields (validateActivity) into the parameters the
// create_activity and update_activity database functions share (Supabase project)
// Usage: supabase.rpc("update_activity", { p_id, ...activityParams(values) });

export const activityParams = (
	values: ReturnType<typeof validateActivity>,
) => ({
	p_name: values.name,
	p_description: values.description,
	p_mood_energy: values.mood_energy,
	p_mood_social: values.mood_social,
	p_mood_adventure: values.mood_adventure,
	p_requires_approval: values.requires_approval,
	// Left out when null, so the database uses its default (no limit)
	p_max_participants: values.max_participants ?? undefined,
	p_starts_at: values.starts_at,
	// Left out when null, so the database stores no end
	p_ends_at: values.ends_at ?? undefined,
	p_lat: values.lat,
	p_lng: values.lng,
	p_category_ids: values.categoryIds,
	// Only counts in a group (the database keeps it false without one)
	p_members_only: values.membersOnly,
});
