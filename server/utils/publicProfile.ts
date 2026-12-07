// Loads a profile as everyone sees it (PublicProfile), by username or id.
// Used by GET /api/users/:username and GET /api/profile/public.
// Secret key: skips RLS, so only public columns leave this function (the id,
// the birth date and the photo key stay here, the age and the photo URL go
// out instead)
// Returns null when there is no such profile
// Usage:
//   const profile = await loadPublicProfile({ username }, user.sub);
//   const person = toUserSummary(row.profiles);

// Someone in a list (UserSummary): the thumbnail's URL (thumbUrl)
export const toUserSummary = (profile: {
	username: string;
	photo_path: string | null;
	thumb_path: string | null;
}): UserSummary => ({
	username: profile.username,
	photo: thumbUrl(profile),
});

export const loadPublicProfile = async (
	by: { username: string } | { id: string },
	viewerId: string,
): Promise<PublicProfile | null> => {
	// eq, not ilike: links use the stored name, and ilike treats "_" as a wildcard
	const query = supabase
		.from("profiles")
		.select(
			"id, username, likes, like_icons, bio, birth_date, location, instagram_url, facebook_url, photo_path, thumb_path",
		);
	const { data, error } = await (
		"id" in by ? query.eq("id", by.id) : query.eq("username", by.username)
	).maybeSingle();

	if (error) throw dbError(error);
	if (!data) return null;

	const { id, birth_date, photo_path, thumb_path, ...fields } = data;
	const isMe = id === viewerId;

	// The next few they joined (or created: the creator is a participant
	// too) that haven't started, soonest first, without members-only ones of
	// groups the viewer isn't in (like isUpcomingAndVisible). All filtered in
	// the query, so past ones are never loaded; needs the viewer's groups
	// first. Group ids are uuids from the database, safe in the filter
	const upcoming = memberGroupIds(viewerId).then((groups) => {
		const query = supabase
			.from("activity_participants")
			.select(
				"activities!inner(id, name, slug, user_id, max_participants, starts_at, ends_at, icon, photo_path, thumb_path, group_id, members_only, activity_participants(count))",
			)
			.eq("user_id", id)
			.eq("status", "accepted")
			.eq("activities.activity_participants.status", "accepted")
			.gt("activities.starts_at", new Date().toISOString());
		return (
			groups.size
				? query.or(`members_only.eq.false,group_id.in.(${[...groups]})`, {
						referencedTable: "activities",
					})
				: query.eq("activities.members_only", false)
		)
			.order("activities(starts_at)", { ascending: true })
			.limit(PROFILE_ACTIVITIES_PREVIEW);
	});

	// Independent of each other, so they run at the same time
	const [rows, friends, friendship, blocked] = await Promise.all([
		upcoming,
		loadFriends(id),
		isMe ? null : findFriendship(viewerId, id),
		// Only whether the viewer blocked them, never the other way round
		isMe ? false : hasBlocked(viewerId, id),
	]);

	if (rows.error) throw dbError(rows.error);

	return {
		...fields,
		photo: photoUrl(photo_path),
		age: birth_date ? ageFromBirthDate(birth_date) : null,
		isMe,
		// From the viewer's side, null on the own profile
		friendship: isMe ? null : friendshipStatus(friendship, viewerId),
		blocked,
		friendCount: friends.length,
		// The first few for the avatar row, the full list is on its own page
		friends: friends.slice(0, PROFILE_FRIENDS_PREVIEW),
		// Tags on the cards are from the viewer's side ("Joined", "Yours", …)
		// Each participant row points to exactly one activity (many-to-one)
		activities: await withParticipation(
			rows.data.map((row) => row.activities),
			viewerId,
		),
	};
};
