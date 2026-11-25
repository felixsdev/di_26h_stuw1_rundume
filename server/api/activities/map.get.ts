// GET /api/activities/map → upcoming activities that have a location, as pins
// for the Discover map, with their moods for the mood filter, the summary for
// the preview card and the creator's username and photo for the pin's avatar.
// Public, like the category pages; logged in, each also says how the user
// relates to it (status tag). Soonest first

export default defineEventHandler(
	async (event): Promise<ActivityMapPoint[]> => {
		// Secret key: skips RLS, so only send public columns (withParticipation
		// drops user_id).
		// Independent of each other, so both run at the same time
		const [user, { data, error }] = await Promise.all([
			currentUser(event),
			supabase
				.from("activities")
				.select(
					"id, name, slug, user_id, max_participants, starts_at, ends_at, photo_path, icon, lat, lng, mood_energy, mood_social, mood_adventure",
				)
				.not("lat", "is", null)
				.not("lng", "is", null)
				// Started activities can't be joined anymore, so they stay off the map
				.gt("starts_at", new Date().toISOString())
				.order("starts_at")
				// Public route: caps the response size and Supabase egress (the 200
				// soonest are plenty for the map)
				.limit(200),
		]);

		if (error) throw dbError(error);

		// activities.user_id has no foreign key to profiles, so the owners come
		// from a second query (profiles.id is the user id)
		const ownerIds = [...new Set(data.map((row) => row.user_id))];
		const [summaries, profiles] = await Promise.all([
			withParticipation(data, user?.sub ?? null),
			ownerIds.length
				? supabase
						.from("profiles")
						.select("id, username, photo_path")
						.in("id", ownerIds)
				: { data: [], error: null },
		]);
		if (profiles.error) throw dbError(profiles.error);
		const owners = new Map(
			profiles.data.map((profile) => [profile.id, profile]),
		);

		// Same order as data. The filters above exclude null lat/lng, the
		// generated types don't know that
		return summaries.map((summary, index) => {
			const row = data[index]!;
			return {
				...summary,
				lat: row.lat!,
				lng: row.lng!,
				mood_energy: row.mood_energy,
				mood_social: row.mood_social,
				mood_adventure: row.mood_adventure,
				owner: owners.get(row.user_id)?.username ?? "?",
				ownerPhoto: photoUrl(owners.get(row.user_id)?.photo_path ?? null),
			};
		});
	},
);
