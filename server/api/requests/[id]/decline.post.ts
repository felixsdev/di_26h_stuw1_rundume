// POST /api/requests/:id/decline → the owner says no. The row stays as
// declined, so the same person can't send the request again
// Body (optional): { message } for the person who asked
// Response: 204, no body

export default defineEventHandler(async (event) => {
	// Messages in the request's language (server/utils/translate.ts)
	const t = await serverT(event);
	const user = await requireUser(event);
	const request = await requireOwnRequest(event, user.sub);
	// Each participant row points to exactly one activity (many-to-one)
	assertNotStarted(request.activities.starts_at, t);
	const message = validateMessage(await readBody(event), t);

	const { error } = await supabase
		.from("activity_participants")
		.update({
			status: "declined",
			decline_message: message,
			// Shows up in their notifications
			answered_at: new Date().toISOString(),
		})
		.eq("id", request.id)
		.eq("status", "pending");

	if (error) throw dbError(error);

	return null;
});
