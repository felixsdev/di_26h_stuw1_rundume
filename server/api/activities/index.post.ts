// POST /api/activities → create an activity for the logged-in user
// Body: { name, description, mood_energy, mood_social, mood_adventure, max_participants, requires_approval, starts_at, ends_at, lat, lng, categoryIds, icon, groupSlug, membersOnly } (at least one category; icon null when a photo follows; groupSlug: a group the user is in, or null)
// The checks live in server/utils/validateActivity.ts (shared with PATCH)
// Response: 201, { slug } (the form uploads the photo there next)

export default defineEventHandler(async (event) => {
	// Messages in the request's language (server/utils/translate.ts)
	const t = await serverT(event);
	const user = await requireUser(event);
	const values = validateActivity(await readBody(event), t);
	// A group activity: only members may post in the group
	const group = values.groupSlug
		? await requireMemberGroup(values.groupSlug, user.sub, t)
		: null;

	// The secret key skips RLS: only write rows for the logged-in user.
	// Database function (Supabase project): inserts the activity and its
	// category links in one transaction, so a failure leaves nothing behind
	let slug = toSlug(values.name, "activity");
	const create = () =>
		supabase.rpc("create_activity", {
			p_user_id: user.sub,
			p_slug: slug,
			...activityParams(values),
			p_group_id: group?.id,
		});

	// 23505: the slug is taken (unique index on activities.slug), so try once
	// more with a new random suffix
	let { error } = await create();
	if (error?.code === "23505") {
		slug = toSlug(values.name, "activity");
		({ error } = await create());
	}
	if (error) throw rpcError(error, t);

	// The cover icon isn't part of create_activity, so it's set right after.
	// The activity exists already: a failure here is only logged, so the form
	// isn't sent again (that would create it twice). It then shows the gray
	// placeholder until the owner picks a cover again
	if (values.icon) {
		const { error: iconError } = await supabase
			.from("activities")
			.update({ icon: values.icon })
			.eq("slug", slug);
		if (iconError) console.error(iconError);
	}

	setResponseStatus(event, 201);
	return { slug };
});
