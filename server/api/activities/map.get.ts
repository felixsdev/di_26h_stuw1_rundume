// GET /api/activities/map → upcoming activities that have a location, as pins
// for the Discover map, with their moods for the mood filter. Public, like the
// category pages. Soonest first

export default defineEventHandler(async (): Promise<ActivityMapPoint[]> => {
	// Secret key: skips RLS, so only select public columns here
	const { data, error } = await supabase
		.from("activities")
		.select(
			"name, slug, starts_at, lat, lng, mood_energy, mood_social, mood_adventure",
		)
		.not("lat", "is", null)
		.not("lng", "is", null)
		// Started activities can't be joined anymore, so they stay off the map
		.gt("starts_at", new Date().toISOString())
		.order("starts_at");

	if (error) throw dbError(error);

	// The filters above exclude null, the generated types don't know that
	return data.map((row) => ({ ...row, lat: row.lat!, lng: row.lng! }));
});
