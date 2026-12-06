// Loads a profile as everyone sees it (PublicProfile), by username or id.
// Used by GET /api/users/:username and GET /api/profile/public.
// Secret key: skips RLS, so only public columns leave this function (the id,
// the birth date and the photo key stay here, the age and the photo URL go
// out instead)
// Returns null when there is no such profile
// Usage:
//   const profile = await loadPublicProfile({ username }, user.sub);
//   const person = toUserSummary(row.profiles);

// Someone in a list (UserSummary): the photo key as its URL
export const toUserSummary = (profile: {
	username: string;
	photo_path: string | null;
}): UserSummary => ({
	username: profile.username,
	photo: photoUrl(profile.photo_path),
});

export const loadPublicProfile = async (
	by: { username: string } | { id: string },
	viewerId: string,
): Promise<PublicProfile | null> => {
	// eq, not ilike: links use the stored name, and ilike treats "_" as a wildcard
	const query = supabase
		.from("profiles")
		.select(
			"id, username, likes, like_icons, bio, birth_date, location, instagram_url, facebook_url, photo_path",
		);
	const { data, error } = await (
		"id" in by ? query.eq("id", by.id) : query.eq("username", by.username)
	).maybeSingle();

	if (error) throw dbError(error);
	if (!data) return null;

	const { id, birth_date, photo_path, ...fields } = data;
	const isMe = id === viewerId;

	// Independent of each other, so they run at the same time. Activities
	// they joined (or created: the creator is a participant too)
	const [rows, friends, friendship, groups, blocked] = await Promise.all([
		supabase
			.from("activity_participants")
			.select(
				"activities(id, name, slug, user_id, max_participants, starts_at, ends_at, icon, photo_path, group_id, members_only)",
			)
			.eq("user_id", id)
			.eq("status", "accepted"),
		loadFriends(id),
		isMe ? null : findFriendship(viewerId, id),
		memberGroupIds(viewerId),
		// Only whether the viewer blocked them, never the other way round
		isMe ? false : hasBlocked(viewerId, id),
	]);

	if (rows.error) throw dbError(rows.error);

	// The next few that haven't started, soonest first, without members-only
	// ones of groups the viewer isn't in. Each participant row points to
	// exactly one activity (many-to-one)
	const now = Date.now();
	const upcoming = rows.data
		.map((row) => row.activities)
		.filter(
			(activity) =>
				Date.parse(activity.starts_at) > now &&
				canSeeActivity(activity, groups),
		)
		.sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))
		.slice(0, PROFILE_ACTIVITIES_PREVIEW);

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
		activities: await withParticipation(upcoming, viewerId),
	};
};
