// GET /api/groups/discover → public groups the logged-in user isn't in yet,
// newest first (at most GROUP_DISCOVER_LIMIT), with their categories (by
// name) and how many are in each. The Groups tab filters them by category

export default defineEventHandler(
	async (event): Promise<GroupDiscoverItem[]> => {
		const user = await requireUser(event);

		// Secret key: skips RLS, so only public groups and public columns
		const [groups, own] = await Promise.all([
			supabase
				.from("groups")
				.select(
					"id, slug, name, photo_path, icon, groups_has_categories(categories(id, name, slug, icon)), group_members(count)",
				)
				.eq("is_public", true)
				.order("created_at", { ascending: false })
				.limit(GROUP_DISCOVER_LIMIT),
			memberGroupIds(user.sub),
		]);
		if (groups.error) throw dbError(groups.error);

		return groups.data
			.filter((group) => !own.has(group.id))
			.map(
				({
					id,
					photo_path,
					groups_has_categories,
					group_members: [count],
					...group
				}) => ({
					...group,
					photo: photoUrl(photo_path),
					// The join table wraps each category (many-to-one)
					categories: groups_has_categories
						.map((row) => row.categories)
						.sort((a, b) => a.name.localeCompare(b.name)),
					memberCount: count?.count ?? 0,
				}),
			);
	},
);
