// GET /api/groups/:slug → one group (GroupView).
// Members get everything: categories, members and upcoming group activities.
// Others get the name, description, photo, categories and who is in it, to
// join: a public group for anyone, a private one only with an open invite
// (and who sent it), and whom of the members they blocked (to warn before
// joining, server/utils/blocks.ts). Anything else is a 404, so private
// groups can't be found by their slug

// Who is in the group, owner first, then by name. With their ids, which
// stay on the server (toMember)
const loadMembers = async (group: { id: string; owner_id: string }) => {
	const { data, error } = await supabase
		.from("group_members")
		.select("user_id, profiles(username, photo_path, thumb_path)")
		.eq("group_id", group.id);
	if (error) throw dbError(error);
	return data
		.map((row) => ({
			...toUserSummary(row.profiles),
			isOwner: row.user_id === group.owner_id,
			id: row.user_id,
		}))
		.sort(
			(a, b) =>
				Number(b.isOwner) - Number(a.isOwner) ||
				a.username.localeCompare(b.username),
		);
};

// A member as the browser gets it: without the id
const toMember = ({ id: _, ...member }: GroupMember & { id: string }) => member;

// The group's categories (the app sorts them by their translated name)
const loadCategories = async (groupId: string) => {
	// The join table wraps each category: [{ categories: {...} }]
	const { data, error } = await supabase
		.from("groups_has_categories")
		.select("categories(id, name, slug, icon)")
		.eq("group_id", groupId);
	if (error) throw dbError(error);
	// Each join row points to exactly one category (many-to-one)
	return data.map((row) => row.categories);
};

export default defineEventHandler(async (event): Promise<GroupView> => {
	const { user, group, member } = await requireGroup(event);
	const base = {
		slug: group.slug,
		name: group.name,
		description: group.description,
		photo: photoUrl(group.photo_path),
		icon: group.icon,
		isPublic: group.is_public,
	};

	if (!member) {
		const invite = await findOpenInvite(group.id, user.sub);
		if (!group.is_public && !invite) {
			throw await apiError(event, 404, "errors.groupNotFound");
		}
		const [members, categories] = await Promise.all([
			loadMembers(group),
			loadCategories(group.id),
		]);
		// Whom of them they blocked, so Join can warn first
		const blocked = await blockedAmong(
			user.sub,
			members.map((member) => member.id),
		);
		return {
			...base,
			isMember: false,
			invitedBy: invite ? toUserSummary(invite.inviter) : null,
			categories,
			members: members.map(toMember),
			blocked: members
				.filter((member) => blocked.has(member.id))
				.map((member) => member.username),
		};
	}

	// Independent of each other, so they run at the same time
	const [members, categories, activities] = await Promise.all([
		loadMembers(group),
		loadCategories(group.id),
		supabase
			.from("activities")
			.select(
				"id, name, slug, user_id, max_participants, starts_at, ends_at, photo_path, thumb_path, icon, members_only, activity_participants(count)",
			)
			.eq("group_id", group.id)
			.eq("activity_participants.status", "accepted")
			.gt("starts_at", new Date().toISOString())
			.order("starts_at"),
	]);
	if (activities.error) throw dbError(activities.error);

	return {
		...base,
		isMember: true,
		id: group.id,
		isOwner: group.owner_id === user.sub,
		categories,
		members: members.map(toMember),
		// Same order as the rows, so members_only is added by index
		activities: (await withParticipation(activities.data, user.sub)).map(
			(summary, index) => ({
				...summary,
				membersOnly: activities.data[index]!.members_only,
			}),
		),
	};
});
