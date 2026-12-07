// PATCH /api/groups/:slug → change a group the logged-in user owns
// Body: GroupInput { name, description, categoryIds, isPublic, icon }. A group
// has a photo or an icon: setting the icon removes the photo.
// The categories are replaced first (set_group_categories, Supabase project,
// one transaction), so an unknown one is a 400 before anything changed
// The slug stays the same, so links keep working
// Response: 204, no body

export default defineEventHandler(async (event) => {
	// Messages in the request's language (server/utils/translate.ts)
	const t = await serverT(event);
	// Before the body check, so a non-owner gets a 403 and never a 400
	const { group } = await requireGroupOwner(event);
	const values = validateGroup(await readBody(event), t);

	const { error: categoriesError } = await supabase.rpc(
		"set_group_categories",
		{ p_group_id: group.id, p_category_ids: values.categoryIds },
	);
	if (categoriesError) throw groupError(categoriesError, t);

	const { error } = await supabase
		.from("groups")
		.update({
			name: values.name,
			description: values.description,
			is_public: values.isPublic,
			icon: values.icon,
			// With an icon the photo goes (its file after the row has changed,
			// removePhoto never throws)
			...(values.icon ? { photo_path: null, thumb_path: null } : {}),
		})
		.eq("id", group.id);
	if (error) throw groupError(error, t);
	if (values.icon) await removePhoto(group.photo_path, group.thumb_path);

	return null;
});
