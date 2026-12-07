// GET /api/activities/map → upcoming activities that have a location, as pins
// for the Discover map, with their moods for the mood filter, the summary for
// the preview card (its photo or icon is also the pin, the description and
// whether joining needs a request too).
// Public, like the category pages; logged in, each also says how the user
// relates to it (status tag). Soonest first

export default defineEventHandler(
	async (event): Promise<ActivityMapPoint[]> => {
		// Secret key: skips RLS, so only send public columns (withParticipation
		// drops user_id).
		// Independent of each other, so both run at the same time
		// The viewer's groups (members-only activities) as soon as the login is
		// known, at the same time as the main query
		const viewer = currentUser(event);
		const [user, groups, { data: rows, error }] = await Promise.all([
			viewer,
			viewer.then((user) => memberGroupIds(user?.sub ?? null)),
			supabase
				.from("activities")
				.select(
					"id, name, slug, description, requires_approval, user_id, max_participants, starts_at, ends_at, photo_path, thumb_path, icon, lat, lng, mood_energy, mood_social, mood_adventure, group_id, members_only, activity_participants(count)",
				)
				.eq("activity_participants.status", "accepted")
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

		// Members-only activities only for their group's members
		const data = rows.filter((row) => canSeeActivity(row, groups));

		const summaries = await withParticipation(data, user?.sub ?? null);

		// Same order as data. The filters above exclude null lat/lng, the
		// generated types don't know that
		return summaries.map((summary, index) => {
			const row = data[index]!;
			return {
				...summary,
				lat: row.lat!,
				lng: row.lng!,
				description: row.description,
				requires_approval: row.requires_approval,
				mood_energy: row.mood_energy,
				mood_social: row.mood_social,
				mood_adventure: row.mood_adventure,
			};
		});
	},
);
