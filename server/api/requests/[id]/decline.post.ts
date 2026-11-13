// POST /api/requests/:id/decline → the owner says no. The row stays as
// declined, so the same person can't send the request again
// Body (optional): { message } for the person who asked
// Response: 204, no body

export default defineEventHandler(async (event) => {
	const user = await requireUser(event);
	const request = await requireOwnRequest(event, user.sub);
	const message = validateMessage(await readBody(event));

	const { error } = await supabase
		.from("activity_participants")
		.update({ status: "declined", decline_message: message })
		.eq("id", request.id)
		.eq("status", "pending");

	if (error) throw dbError(error);

	return null;
});
