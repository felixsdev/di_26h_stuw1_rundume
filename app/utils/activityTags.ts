import type { TagType } from "~/components/Ui/Tag.vue";

// Labels for an activity's status and room left, used as tags on
// <ActivityCard> and <ActivityPreview>
// label: a translation key, count: its plural count (spots left)
export type ActivityTag = { label: string; count?: number; type: TagType };

// How the logged-in user relates to it, each its own brown tone
const STATUS_TAGS: Record<NonNullable<ParticipationStatus>, ActivityTag> = {
	owner: { label: "activity.tags.owner", type: "dark" },
	accepted: { label: "activity.tags.accepted", type: "brown" },
	pending: { label: "activity.tags.pending", type: "taupe" },
	declined: { label: "activity.tags.declined", type: "faded" },
};

export const statusTag = (status: ParticipationStatus) =>
	status ? STATUS_TAGS[status] : null;

// How much room is left (no limit: open to all). null once it has started
export const roomTag = (
	activity: Pick<
		ActivitySummary,
		"full" | "isOver" | "max_participants" | "participantCount"
	>,
): ActivityTag | null => {
	const { full, isOver, max_participants, participantCount } = activity;
	if (isOver) return null;
	if (full) return { label: "activity.spots.full", type: "interest" };
	if (max_participants === null)
		return { label: "activity.spots.openToAll", type: "beige" };
	const left = max_participants - participantCount;
	return { label: "activity.spots.left", count: left, type: "info" };
};
