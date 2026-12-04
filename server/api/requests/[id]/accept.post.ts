// POST /api/requests/:id/accept → the owner lets someone join their activity
// Response: 204, no body

export default defineEventHandler(async (event) => {
	// Messages in the request's language (server/utils/translate.ts)
	const t = await serverT(event);
	const user = await requireUser(event);
	const request = await requireOwnRequest(event, user.sub);
	// Each participant row points to exactly one activity (many-to-one).
	// accept_request checks again with the row locked
	assertNotStarted(request.activities.starts_at, t);

	// Database function (Supabase project): checks for a free spot while the
	// activity row is locked, then accepts
	const { error } = await supabase.rpc("accept_request", {
		p_participant_id: request.id,
	});

	if (error) throw rpcError(error, t);

	return null;
});
