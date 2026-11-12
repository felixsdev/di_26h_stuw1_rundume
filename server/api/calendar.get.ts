// GET /api/calendar → activities created by the logged-in user

export default defineEventHandler(async (event): Promise<ActivitySummary[]> => {
	const user = await requireUser(event);

	const { data, error } = await supabase
		.from("activities")
		.select("id, name, slug")
		.eq("user_id", user.sub)
		.order("created_at", { ascending: false });

	if (error) throw dbError(error);

	return data;
});
