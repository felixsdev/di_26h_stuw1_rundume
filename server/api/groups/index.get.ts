// GET /api/groups → the groups of the logged-in user, for the Groups tab in
// /chats: latest message first, groups without messages after that, newest
// first. With how many are in each

export default defineEventHandler(async (event): Promise<GroupSummary[]> => {
	const user = await requireUser(event);

	// Secret key: skips RLS, so only read the logged-in user's own rows here.
	// With each group only its latest message (order and limit apply to the
	// messages of each group, not to the whole list)
	const { data, error } = await supabase
		.from("group_members")
		.select(
			"groups(id, slug, name, photo_path, thumb_path, icon, created_at, group_members(count), group_messages(body, created_at, profiles(username)))",
		)
		.eq("user_id", user.sub)
		.order("created_at", {
			referencedTable: "groups.group_messages",
			ascending: false,
		})
		.limit(1, { referencedTable: "groups.group_messages" });

	if (error) throw dbError(error);

	// Each member row points to exactly one group (many-to-one)
	const groups = data.map(
		({
			groups: {
				photo_path,
				thumb_path,
				created_at,
				group_members: [count],
				group_messages: [message],
				...group
			},
		}) => ({
			...group,
			photo: thumbUrl({ photo_path, thumb_path }),
			memberCount: count?.count ?? 0,
			createdAt: created_at,
			lastMessage: toLastMessage(message),
		}),
	);

	// Groups without messages: newest first
	groups.sort(
		byLastMessage((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
	);

	return groups.map(({ createdAt, ...group }) => group);
});
