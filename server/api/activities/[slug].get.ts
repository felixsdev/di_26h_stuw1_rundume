// GET /api/activities/:slug → one activity: its moods, its categories, who
// takes part (creator first), and how the logged-in user relates to it.
// Public, but logged out without the people and only before it starts.
// Members-only activities (of a group) are a 404 for everyone else, except
// who joined or asked to join (canSeeActivity). blocked: whom of those who
// joined the viewer blocked (server/utils/blocks.ts).
// Open requests are answered in the notifications (server/utils/notifications.ts)

export default defineEventHandler(async (event): Promise<ActivityDetail> => {
	// The router only matches this route with a slug
	const slug = getRouterParam(event, "slug")!;

	// Secret key: skips RLS, so only select public columns here
	// Independent of each other, so both run at the same time
	// The viewer's groups (members-only activities) as soon as the login is
	// known, at the same time as the main query
	const viewer = currentUser(event);
	const [user, memberOf, { data, error }] = await Promise.all([
		viewer,
		viewer.then((user) => memberGroupIds(user?.sub ?? null)),
		supabase
			.from("activities")
			.select(
				"name, slug, description, mood_energy, mood_social, mood_adventure, max_participants, requires_approval, starts_at, ends_at, lat, lng, user_id, photo_path, thumb_path, icon, group_id, members_only, groups(slug, name, is_public), activities_has_categories(categories(id, name, slug, icon)), activity_participants(user_id, status, profiles(username, photo_path, thumb_path, location))",
			)
			.eq("slug", slug)
			.maybeSingle(),
	]);

	if (error) throw dbError(error);
	if (!data) throw await apiError(event, 404, "errors.activityNotFound");

	const ownStatus = user
		? data.activity_participants.find((row) => row.user_id === user.sub)?.status
		: null;
	if (!canSeeActivity(data, memberOf, ownStatus)) {
		throw await apiError(event, 404, "errors.activityNotFound");
	}

	const {
		activities_has_categories,
		activity_participants,
		user_id,
		photo_path,
		thumb_path,
		group_id,
		members_only,
		groups,
		...activity
	} = data;
	const isOwner = !!user && user.sub === user_id;
	const isOver = Date.parse(activity.starts_at) <= Date.now();
	const isFinished =
		activityEnd(activity.starts_at, activity.ends_at).getTime() <= Date.now();

	// Logged out (also search engines): a started activity is gone, so who
	// went there doesn't stay public
	if (!user && isOver) {
		throw await apiError(event, 404, "errors.activityNotFound");
	}

	const accepted = activity_participants.filter(
		(row) => row.status === "accepted",
	);
	// The creator joins their own activity as accepted
	const owner = accepted.find((row) => row.user_id === user_id);
	const own =
		user && activity_participants.find((row) => row.user_id === user.sub);
	// Whom of those who joined the viewer blocked, so Join can warn first.
	// Only while they aren't in it themselves (nothing left to warn about)
	const blocked =
		user && !own
			? await blockedAmong(
					user.sub,
					accepted.map((row) => row.user_id),
				)
			: new Set<string>();

	return {
		...activity,
		photo: photoUrl(photo_path),
		isOwner,
		isOver,
		isFinished,
		// Only when the viewer can open the group: they're in it, or it's public
		group:
			groups && group_id && (groups.is_public || memberOf.has(group_id))
				? { slug: groups.slug, name: groups.name }
				: null,
		membersOnly: members_only,
		// The join table wraps each category: [{ categories: {...} }] → [{...}]
		// Each join row points to exactly one category (many-to-one)
		categories: activities_has_categories.map((row) => row.categories),
		participantCount: accepted.length,
		full:
			activity.max_participants !== null &&
			accepted.length >= activity.max_participants,
		myStatus: isOwner
			? "owner"
			: own && isParticipantStatus(own.status)
				? own.status
				: null,
		// People only for logged-in users: logged out, the page is public (and
		// can be indexed), so it shows the count and no names or photos
		organizer:
			user && owner
				? {
						...toUserSummary(owner.profiles),
						location: owner.profiles.location,
					}
				: null,
		// The creator (first) and who joined. Open and declined requests aren't
		// listed
		participants: !user
			? []
			: [
					...accepted.filter((row) => row.user_id === user_id),
					...accepted.filter((row) => row.user_id !== user_id),
				].map((row) => ({
					...toUserSummary(row.profiles),
					status: row.user_id === user_id ? "owner" : "accepted",
					isMe: !!user && row.user_id === user.sub,
				})),
		// Usernames, in the order of participants
		blocked: accepted
			.filter((row) => blocked.has(row.user_id))
			.map((row) => row.profiles.username),
	};
});
