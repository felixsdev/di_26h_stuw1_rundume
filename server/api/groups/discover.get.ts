// GET /api/groups/discover → public groups the logged-in user isn't in yet,
// newest first (at most GROUP_DISCOVER_LIMIT), with how many are in each

export default defineEventHandler(
	async (event): Promise<GroupDiscoverItem[]> => {
		const user = await requireUser(event);

		// Secret key: skips RLS, so only public groups and public columns
		const [groups, own] = await Promise.all([
			supabase
				.from("groups")
				.select(
					"id, slug, name, photo_path, thumb_path, icon, group_members(count)",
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
				({ id, photo_path, thumb_path, group_members: [count], ...group }) => ({
					...group,
					photo: thumbUrl({ photo_path, thumb_path }),
					memberCount: count?.count ?? 0,
				}),
			);
	},
);
