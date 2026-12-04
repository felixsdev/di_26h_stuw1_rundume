// POST /api/friends/:username → asks someone to be friends. When they already
// asked the logged-in user, that request is accepted instead
// Response: 201, { friendship: "outgoing" | "friends" }

export default defineEventHandler(async (event) => {
	// Messages in the request's language (server/utils/translate.ts)
	const t = await serverT(event);
	const { user, other, friendship } = await requireFriendTarget(event);

	if (friendship) {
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
