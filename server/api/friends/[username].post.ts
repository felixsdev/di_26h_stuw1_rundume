// POST /api/friends/:username → asks someone to be friends. When they already
// asked the logged-in user, that request is accepted instead
// Response: 201, { friendship: "outgoing" | "friends" }

export default defineEventHandler(async (event) => {
	const { user, other, friendship } = await requireFriendTarget(event);

	if (friendship) {
		const status = friendshipStatus(friendship, user.sub);
		if (status !== "incoming") {
			throw createError({
				status: 409,
				message:
					status === "friends"
						? "You are already friends"
						: "You already asked to be friends",
			});
		}

		const { error } = await supabase
			.from("friendships")
			.update({ status: "accepted", answered_at: new Date().toISOString() })
			.eq("id", friendship.id)
			.eq("status", "pending");

		if (error) throw dbError(error);
		setResponseStatus(event, 201);
		return { friendship: "friends" as const };
	}

	const { error } = await supabase
		.from("friendships")
		.insert({ requester_id: user.sub, addressee_id: other.id });

	// 23505: the other one asked at the same moment (unique pair index)
	if (error?.code === "23505") {
		throw createError({
			status: 409,
			message: "You already asked to be friends",
		});
	}
	if (error) throw dbError(error);

	setResponseStatus(event, 201);
	return { friendship: "outgoing" as const };
});
