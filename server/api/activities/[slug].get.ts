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
	| MoodKey
> & {
	// True if the logged-in user created it (the owner id itself is not sent)
	isOwner: boolean;
	categories: CategorySummary[];
	// Accepted participants, the owner not counted
	participantCount: number;
	// The logged-in user's own row (null when logged out, or none yet)
	myStatus: ParticipationStatus;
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
				"name, slug, description, mood_energy, mood_social, mood_adventure, max_participants, requires_approval, user_id, activities_has_categories(categories(id, name, slug, icon)), activity_participants(id, user_id, status, profiles(username))",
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

	// activities.user_id points to auth.users, not profiles, so the creator's
	// username can't be embedded above and needs its own query
	const { data: creator, error: creatorError } = await supabase
		.from("profiles")
		.select("username")
		.eq("id", user_id)
		.maybeSingle();
	if (creatorError) throw dbError(creatorError);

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
		// The join table wraps each category: [{ categories: {...} }] → [{...}]
		// Each join row points to exactly one category (many-to-one)
		categories: activities_has_categories.map((row) => row.categories),
		participantCount: accepted.length,
		myStatus: isOwner
			? "owner"
			: ((own?.status as ParticipationStatus | undefined) ?? null),
		// Everybody sees the creator and who joined. Open requests (first, they
		// need an answer) only go to the owner. Declined requests aren't listed
		participants: [
			...(creator
				? [{ id: null, username: creator.username, status: "owner" as const }]
				: []),
			...(isOwner ? pending : []).concat(accepted).map((row) => ({
				id: row.id,
				username: row.profiles.username,
				status: row.status as "accepted" | "pending",
			})),
		],
	};
});
