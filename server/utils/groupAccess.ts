// Members-only activities (activities.members_only) are only for the members
// of their group. Lists and pages that show activities to anyone filter with
// these: the groups the viewer is in, then each activity against them.
// Who joined or asked to join keeps seeing it on its page (ownStatus), also
// when they leave the group later. Lists stay for members only (participants
// have it in their calendar).
// Leaving a group never happens while someone is in its upcoming activities
// (openGroupActivities), only after they started.
// Usage:
//   const groups = await memberGroupIds(user?.sub ?? null);
//   rows.filter((activity) => canSeeActivity(activity, groups));
//   canSeeActivity(activity, groups, ownRow?.status);
//   rows.filter(isUpcomingAndVisible(groups));

// Ids of the groups the user is in (none when logged out)
export const memberGroupIds = async (userId: string | null) => {
	if (!userId) return new Set<string>();
	const { data, error } = await supabase
		.from("group_members")
		.select("group_id")
		.eq("user_id", userId);
	if (error) throw dbError(error);
	return new Set(data.map((row) => row.group_id));
};

export const canSeeActivity = (
	activity: { members_only: boolean; group_id: string | null },
	groupIds: Set<string>,
	// The viewer's participant row status, if any
	ownStatus?: string | null,
) =>
	!activity.members_only ||
	ownStatus === "accepted" ||
	ownStatus === "pending" ||
	(activity.group_id !== null && groupIds.has(activity.group_id));

// For lists of upcoming activities (category pages, profiles): one that
// hasn't started and that the viewer may see. now: taken once per request
export const isUpcomingAndVisible =
	(groupIds: Set<string>, now = Date.now()) =>
	(activity: {
		starts_at: string;
		members_only: boolean;
		group_id: string | null;
	}) =>
		Date.parse(activity.starts_at) > now && canSeeActivity(activity, groupIds);

// The group rule: who has an upcoming activity in a group (their own, or one
// they joined or asked to join) stays in it until those have started. Leaving
// and removing check this (members/[username].delete.ts); a group with
// upcoming activities can't be deleted ([slug].delete.ts). Upcoming = not
// started, like isOver everywhere else.
// Returns the names of those activities, soonest first (none: free to go)
// Usage: const names = await openGroupActivities(group.id, profile.id);
export const openGroupActivities = async (groupId: string, userId: string) => {
	// Only the user's own participant row comes along (filter on the embed)
	const { data, error } = await supabase
		.from("activities")
		.select("name, user_id, activity_participants(status)")
		.eq("group_id", groupId)
		.gt("starts_at", new Date().toISOString())
		.eq("activity_participants.user_id", userId)
		.order("starts_at");
	if (error) throw dbError(error);
	return data
		.filter(
			(activity) =>
				activity.user_id === userId ||
				activity.activity_participants.some(
					(row) => row.status === "accepted" || row.status === "pending",
				),
		)
		.map((activity) => activity.name);
};

// Checks a group slug from the activity form: the user has to be a member.
// Returns the group's id and slug, or throws 404/403
// Usage: const group = await requireMemberGroup(values.groupSlug, user.sub, t);
export const requireMemberGroup = async (
	slug: string,
	userId: string,
	t: Translate,
) => {
	const { data, error } = await supabase
		.from("groups")
		.select("id, slug, group_members(user_id)")
		.eq("slug", slug)
		.eq("group_members.user_id", userId)
		.maybeSingle();
	if (error) throw dbError(error);
	if (!data)
		throw createError({ status: 404, message: t("errors.groupNotFound") });
	if (data.group_members.length === 0) {
		throw createError({ status: 403, message: t("activity.onlyMembersPost") });
	}
	return { id: data.id, slug: data.slug };
};
