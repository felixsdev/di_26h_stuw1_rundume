// GET /api/activities/:slug → one activity: its moods, its categories, who
// takes part (creator first), and how the logged-in user relates to it.
// Open requests are answered in the notifications (server/utils/notifications.ts)

export default defineEventHandler(async (event): Promise<ActivityDetail> => {
	// The router only matches this route with a slug
	const slug = getRouterParam(event, "slug")!;

	// Secret key: skips RLS, so only select public columns here
	// Independent of each other, so both run at the same time
	const [user, { data, error }] = await Promise.all([
		currentUser(event),
		supabase
			.from("activities")
			.select(
				"name, slug, description, mood_energy, mood_social, mood_adventure, max_participants, requires_approval, starts_at, ends_at, lat, lng, user_id, photo_path, icon, activities_has_categories(categories(id, name, slug, icon)), activity_participants(id, user_id, status, profiles(username, photo_path, location))",
			)
			.eq("slug", slug)
			.maybeSingle(),
	]);

	if (error) throw dbError(error);
	if (!data) throw createError({ status: 404, message: "Activity not found" });

	const {
		activities_has_categories,
		activity_participants,
		user_id,
		photo_path,
		...activity
	} = data;
	const isOwner = !!user && user.sub === user_id;

	const accepted = activity_participants.filter(
		(row) => row.status === "accepted",
	);
	// The creator joins their own activity as accepted
	const owner = accepted.find((row) => row.user_id === user_id);
	const own =
		user && activity_participants.find((row) => row.user_id === user.sub);

	return {
		...activity,
		photo: photoUrl(photo_path),
		isOwner,
		isOver: Date.parse(activity.starts_at) <= Date.now(),
		// The join table wraps each category: [{ categories: {...} }] → [{...}]
		// Each join row points to exactly one category (many-to-one)
		categories: activities_has_categories.map((row) => row.categories),
		participantCount: accepted.length,
		full:
			activity.max_participants !== null &&
			accepted.length >= activity.max_participants,
		myStatus: isOwner
			? "owner"
			: ((own?.status as ParticipationStatus | undefined) ?? null),
		organizer: owner
			? {
					username: owner.profiles.username,
					location: owner.profiles.location,
					photo: photoUrl(owner.profiles.photo_path),
				}
			: null,
		// The creator (first) and who joined. Open and declined requests aren't
		// listed
		participants: [
			...accepted.filter((row) => row.user_id === user_id),
			...accepted.filter((row) => row.user_id !== user_id),
		].map((row) => ({
			id: row.id,
			username: row.profiles.username,
			photo: photoUrl(row.profiles.photo_path),
			status: row.user_id === user_id ? "owner" : "accepted",
			isMe: !!user && row.user_id === user.sub,
		})),
	};
});
