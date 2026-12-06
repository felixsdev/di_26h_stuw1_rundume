// POST /api/friends/:username → asks someone to be friends. When they already
// asked the logged-in user, that request is accepted instead.
// After they declined an earlier request, only once CONTACT_COOLDOWN_DAYS have
// passed (409). The one who declined may ask any time. Not when either one
// blocked the other (403, server/utils/blocks.ts)
// Response: 201, { friendship: "outgoing" | "friends" }

export default defineEventHandler(async (event) => {
	// Messages in the request's language (server/utils/translate.ts)
	const t = await serverT(event);
	const { user, other, friendship } = await requireFriendTarget(event);
	await assertNotBlocked(event, user.sub, other.id);

	if (friendship?.status === "declined") {
		if (
			friendship.requester_id === user.sub &&
			isCoolingDown(friendship.answered_at)
		) {
			throw await apiError(event, 409, "errors.friendCooldown", {
				days: CONTACT_COOLDOWN_DAYS,
			});
		}
		// A new row (new id) instead of reusing the declined one, so a removed
		// notification of the old request can't hide the new one
		const { error } = await supabase
			.from("friendships")
			.delete()
			.eq("id", friendship.id);
		if (error) throw dbError(error);
	} else if (friendship) {
		const status = friendshipStatus(friendship, user.sub);
		if (status !== "incoming") {
			throw await apiError(
				event,
				409,
				status === "friends"
					? "errors.alreadyFriends"
					: "errors.alreadyAskedFriend",
			);
		}

		await acceptFriendship(friendship.id, t);
		setResponseStatus(event, 201);
		return { friendship: "friends" as const };
	}

	const { error } = await supabase
		.from("friendships")
		.insert({ requester_id: user.sub, addressee_id: other.id });

	// 23505: the other one asked at the same moment (unique pair index)
	if (error?.code === "23505") {
		throw await apiError(event, 409, "errors.alreadyAskedFriend");
	}
	if (error) throw dbError(error);

	setResponseStatus(event, 201);
	return { friendship: "outgoing" as const };
});
