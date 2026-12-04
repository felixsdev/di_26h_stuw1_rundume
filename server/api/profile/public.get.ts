// GET /api/profile/public → the logged-in user's own profile as others see it
// (PublicProfile), for /profile

export default defineEventHandler(async (event): Promise<PublicProfile> => {
	const user = await requireUser(event);
	const profile = await loadPublicProfile({ id: user.sub }, user.sub);
	if (!profile) throw await apiError(event, 404, "errors.profileNotFound");

	return profile;
});
