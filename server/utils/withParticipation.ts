// Turns activity rows into ActivitySummary for a list: adds how the logged-in
// user relates to each one (status), how many have joined (participantCount),
// whether every spot is taken (full), whether it has started (isOver) and the
// URL of its photo (icon: the cover without one). The owner id and the photo key are only read here, it never reaches the browser.
// Same order as rows, so callers can add their own fields by index
// The rows bring how many joined (activity_participants(count), accepted
// only, see ActivityRow), so that is no extra query
// Usage: return withParticipation(rows, user?.sub ?? null);

type ActivityRow = Pick<
	Tables<"activities">,
	| "id"
	| "name"
	| "slug"
	| "user_id"
	| "max_participants"
	| "starts_at"
	| "ends_at"
	| "photo_path"
	| "thumb_path"
	| "icon"
> & {
	// How many joined: select "activity_participants(count)" with
	// .eq("<path to it>.activity_participants.status", "accepted")
	activity_participants: { count: number }[];
};

export const withParticipation = async (
	rows: ActivityRow[],
	userId: string | null,
): Promise<ActivitySummary[]> => {
	if (rows.length === 0) return [];
	const ids = rows.map((row) => row.id);

	// The counts come with the rows. Logged out: there is no own row, so
	// that query is skipped
	const own = userId
		? await supabase
				.from("activity_participants")
				.select("activity_id, status")
				.in("activity_id", ids)
				.eq("user_id", userId)
		: { data: [], error: null };
	if (own.error) throw dbError(own.error);

	const counts = new Map(
		rows.map((row) => [row.id, row.activity_participants[0]?.count ?? 0]),
	);
	const statuses = new Map(
		own.data.map((row) => [
			row.activity_id,
			isParticipantStatus(row.status) ? row.status : null,
		]),
	);

	const now = Date.now();
	return rows.map(
		({
			id,
			name,
			slug,
			user_id,
			max_participants,
			starts_at,
			ends_at,
			photo_path,
			thumb_path,
			icon,
		}) => ({
			id,
			name,
			slug,
			starts_at,
			ends_at,
			max_participants,
			participantCount: counts.get(id) ?? 0,
			isOver: Date.parse(starts_at) <= now,
			status:
				userId && user_id === userId ? "owner" : (statuses.get(id) ?? null),
			full:
				max_participants !== null && (counts.get(id) ?? 0) >= max_participants,
			photo: thumbUrl({ photo_path, thumb_path }),
			icon,
		}),
	);
};
