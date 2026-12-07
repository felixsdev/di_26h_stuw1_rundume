// Turns activity rows into ActivitySummary for a list: adds how the logged-in
// user relates to each one (status), how many have joined (participantCount),
// whether every spot is taken (full), whether it has started (isOver) and the
// URL of its photo (icon: the cover without one). The owner id and the photo key are only read here, it never reaches the browser.
// Same order as rows, so callers can add their own fields by index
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
>;

export const withParticipation = async (
	rows: ActivityRow[],
	userId: string | null,
): Promise<ActivitySummary[]> => {
	if (rows.length === 0) return [];
	const ids = rows.map((row) => row.id);

	// Independent of each other, so both run at the same time.
	// Logged out: there is no own row, so that query is skipped
	const [accepted, own] = await Promise.all([
		supabase
			.from("activity_participants")
			.select("activity_id")
			.in("activity_id", ids)
			.eq("status", "accepted"),
		userId
			? supabase
					.from("activity_participants")
					.select("activity_id, status")
					.in("activity_id", ids)
					.eq("user_id", userId)
			: { data: [], error: null },
	]);
	if (accepted.error) throw dbError(accepted.error);
	if (own.error) throw dbError(own.error);

	const counts = new Map<string, number>();
	for (const { activity_id } of accepted.data) {
		counts.set(activity_id, (counts.get(activity_id) ?? 0) + 1);
	}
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
