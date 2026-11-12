// POST /api/requests/:id/decline → the owner says no. The row stays as
// declined, so the same person can't send the request again
// Response: 204, no body

export default defineEventHandler(async (event) => {
	const user = await requireUser(event);
	const request = await requireOwnRequest(event, user.sub);

	const { error } = await supabase
		.from("activity_participants")
		.update({ status: "declined" })
		.eq("id", request.id)
		.eq("status", "pending");

	if (error) throw dbError(error);

	return null;
});
