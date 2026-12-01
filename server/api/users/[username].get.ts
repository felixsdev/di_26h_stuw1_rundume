// GET /api/users/:username → public profile of any user (PublicProfile).
// Only for logged-in users

export default defineEventHandler(async (event): Promise<PublicProfile> => {
	// The router only matches this route with a username. Decoded, since
	// usernames can contain letters like "é", which arrive percent-encoded
	const username = getRouterParam(event, "username", { decode: true })!;

	// The viewer is needed for isMe and the card tags, so no data goes out
	// without login
	const user = await requireUser(event);
	const profile = await loadPublicProfile({ username }, user.sub);
	if (!profile) throw createError({ status: 404, message: "User not found." });

	return profile;
});
