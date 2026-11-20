// GET /api/activities/:slug → one activity: its moods, its categories, who
// takes part (creator first), and how the logged-in user relates to it.
// Only the owner also gets the open requests

type Activity = Pick<
	Tables<"activities">,
	| "name"
	| "slug"
	| "description"
	| "max_participants"
	| "requires_approval"
	| "starts_at"
	| "ends_at"
	| "lat"
	| "lng"
	| MoodKey
> & {
	// It has started: nobody can join, the owner can't change it anymore.
	// Decided here, so the server-rendered page and the browser agree
	isOver: boolean;
	// True if the logged-in user created it (the owner id itself is not sent)
	isOwner: boolean;
	categories: CategorySummary[];
	// Accepted participants, the creator included
	participantCount: number;
	// The logged-in user's own row (null when logged out, or none yet)
	myStatus: ParticipationStatus;
	// What the owner wrote when declining the logged-in user's request
	declineMessage: string | null;
	// Creator, then (owner only) open requests, then who joined
	participants: Participant[];
};

export default defineEventHandler(async (event): Promise<Activity> => {
	// The router only matches this route with a slug
	const slug = getRouterParam(event, "slug")!;

	// Secret key: skips RLS, so only select public columns here
	// Independent of each other, so both run at the same time
	const [user, { data, error }] = await Promise.all([
		currentUser(event),
		supabase
			.from("activities")
			.select(
				"name, slug, description, mood_energy, mood_social, mood_adventure, max_participants, requires_approval, starts_at, ends_at, lat, lng, user_id, activities_has_categories(categories(id, name, slug, icon)), activity_participants(id, user_id, status, request_message, decline_message, profiles(username))",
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
		...activity
	} = data;
	const isOwner = !!user && user.sub === user_id;

	const accepted = activity_participants.filter(
		(row) => row.status === "accepted",
	);
	const pending = activity_participants.filter(
		(row) => row.status === "pending",
	);
	const own =
		user && activity_participants.find((row) => row.user_id === user.sub);

	return {
		...activity,
		isOwner,
		isOver: Date.parse(activity.starts_at) <= Date.now(),
		// The join table wraps each category: [{ categories: {...} }] → [{...}]
		// Each join row points to exactly one category (many-to-one)
		categories: activities_has_categories.map((row) => row.categories),
		participantCount: accepted.length,
		myStatus: isOwner
			? "owner"
			: ((own?.status as ParticipationStatus | undefined) ?? null),
		declineMessage:
			own?.status === "declined" ? (own.decline_message ?? null) : null,
		// Everybody sees the creator (first) and who joined. Open requests only
		// go to the owner. Declined requests aren't listed
		participants: [
			...accepted.filter((row) => row.user_id === user_id),
			...(isOwner ? pending : []),
			...accepted.filter((row) => row.user_id !== user_id),
		].map((row) => ({
			id: row.id,
			username: row.profiles.username,
			status:
				row.user_id === user_id
					? "owner"
					: (row.status as "accepted" | "pending"),
			isMe: !!user && row.user_id === user.sub,
			// Only pending rows are in the list for anyone but the owner, so the
			// message never reaches other people
			message: row.status === "pending" ? row.request_message : null,
		})),
	};
});
