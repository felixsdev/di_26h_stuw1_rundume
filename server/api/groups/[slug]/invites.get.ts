// GET /api/groups/:slug/invites?search=… → people to invite to the group
// (GroupInviteCandidate[]): up to 20 whose username contains the search
// (searchUsers), each with where they stand: member, invited (open invite)
// or none. Only for members (any member may invite)

export default defineEventHandler(
	async (event): Promise<GroupInviteCandidate[]> => {
		const { user, group } = await requireGroupMember(event);
		const users = await searchUsers(getQuery(event).search, user.sub);
		if (!users.length) return [];

		// Who of them is in the group or invited, in two queries at once
		const ids = users.map((other) => other.id);
		const [members, invites] = await Promise.all([
			supabase
				.from("group_members")
				.select("user_id")
				.eq("group_id", group.id)
				.in("user_id", ids),
			supabase
				.from("group_invites")
				.select("invitee_id")
				.eq("group_id", group.id)
				.eq("status", "pending")
				.in("invitee_id", ids),
		]);
		if (members.error) throw dbError(members.error);
		if (invites.error) throw dbError(invites.error);

		const memberIds = new Set(members.data.map((row) => row.user_id));
		const invitedIds = new Set(invites.data.map((row) => row.invitee_id));

		return users.map((other) => ({
			...toUserSummary(other),
			state: memberIds.has(other.id)
				? "member"
				: invitedIds.has(other.id)
					? "invited"
					: "none",
		}));
	},
);
