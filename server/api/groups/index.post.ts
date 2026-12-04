// POST /api/groups → create a group, owned by the logged-in user, who is
// its first member
// Body: GroupInput { name, description, categoryIds, isPublic, icon } (icon
// null when a photo follows). The categories go in groups_has_categories
// (set_group_categories, Supabase project)
// Response: 201, { slug } (the form uploads the photo there next)

export default defineEventHandler(async (event) => {
	// Messages in the request's language (server/utils/translate.ts)
	const t = await serverT(event);
	const user = await requireUser(event);
	const values = validateGroup(await readBody(event), t);

	// The secret key skips RLS: only write rows for the logged-in user
	const insert = () =>
		supabase
			.from("groups")
			.insert({
				slug: toSlug(values.name, "group"),
				name: values.name,
				description: values.description,
				is_public: values.isPublic,
				icon: values.icon,
				owner_id: user.sub,
			})
			.select("id, slug")
			.single();

	// 23505: the slug is taken (unique), so try once more with a new suffix
	let { data, error } = await insert();
	if (error?.code === "23505") ({ data, error } = await insert());
	if (error || !data) throw error ? groupError(error, t) : dbError(null);

	const { error: memberError } = await supabase
		.from("group_members")
		.insert({ group_id: data.id, user_id: user.sub });
	if (memberError) {
		// Without the owner's row nobody could open it: undo
		await supabase.from("groups").delete().eq("id", data.id);
		throw dbError(memberError);
	}

	if (values.categoryIds.length) {
		const { error: categoriesError } = await supabase.rpc(
			"set_group_categories",
			{ p_group_id: data.id, p_category_ids: values.categoryIds },
		);
		if (categoriesError) {
			// A category that doesn't exist (23503): undo, the form shows why
			await supabase.from("groups").delete().eq("id", data.id);
			throw groupError(categoriesError, t);
		}
	}

	setResponseStatus(event, 201);
	return { slug: data.slug };
});
