// DELETE /api/notifications/:key → removes one notification from the own
// list (key: "<type>:<row id>", see shared/utils/notificationKey.ts). Only
// hides it: an open request stays open. Removing it twice is fine
// Response: 204, no body

export default defineEventHandler(async (event) => {
	const user = await requireUser(event);
	const key = getRouterParam(event, "key", { decode: true });

	if (!isNotificationKey(key)) {
		throw createError({ status: 400, message: "Unknown notification." });
	}

	const { error } = await supabase
		.from("notification_dismissals")
		.upsert(
			{ user_id: user.sub, key },
			{ onConflict: "user_id,key", ignoreDuplicates: true },
		);

	if (error) throw dbError(error);

	return null;
});
