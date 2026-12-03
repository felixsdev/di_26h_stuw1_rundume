// DELETE /api/profile → delete the logged-in user's account
// The profile and the activities go with the login (on delete cascade from
// auth.users), and the activities take their category links along
// (supabase/schema.sql). Their photos (profile and activities) are removed
// from R2 afterwards. The page signs out in the browser afterwards.
// Not while they own a group (409): they hand it over or delete it first
// Response: 204, no body

export default defineEventHandler(async (event) => {
	const user = await requireUser(event);

	const { data: owned, error: ownedError } = await supabase
		.from("groups")
		.select("name")
		.eq("owner_id", user.sub)
		.order("name");
	if (ownedError) throw dbError(ownedError);
	if (owned.length) {
		const names = owned.map((group) => `“${group.name}”`).join(", ");
		throw createError({
			status: 409,
			message: `You own ${owned.length === 1 ? "the group" : "the groups"} ${names}. Make someone else the owner or delete ${owned.length === 1 ? "it" : "them"} first.`,
		});
	}

	// Read before the rows are gone. Independent, so both run at the same time
	const [profile, activities] = await Promise.all([
		supabase
			.from("profiles")
			.select("photo_path")
			.eq("id", user.sub)
			.maybeSingle(),
		supabase.from("activities").select("photo_path").eq("user_id", user.sub),
	]);
	if (profile.error) throw dbError(profile.error);
	if (activities.error) throw dbError(activities.error);

	const { error } = await supabase.auth.admin.deleteUser(user.sub);
	if (error) throw dbError(error);

	await removePhoto(
		profile.data?.photo_path,
		...activities.data.map((row) => row.photo_path),
	);
	return null;
});
