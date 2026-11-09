// Columns POST and PATCH /api/activities send back (type: ActivityFields)
// A literal string (as const), so supabase-js still infers the row type from it
// Usage: .rpc("create_activity", { ... }).select(ACTIVITY_FIELDS_SELECT)

export const ACTIVITY_FIELDS_SELECT =
	"id, name, slug, description, mood_energy, mood_social, mood_adventure" as const;
