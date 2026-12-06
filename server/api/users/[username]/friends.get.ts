// GET /api/users/:username/friends → their friends (UserSummary[]), by username.
// Only for logged-in users

export default defineEventHandler(async (event): Promise<UserSummary[]> => {
	await requireUser(event);
	const profile = await requireProfileByUsername(event);
	return loadFriends(profile.id);
});
