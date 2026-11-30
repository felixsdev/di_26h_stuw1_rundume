import type { TagType } from "~/components/Ui/Tag.vue";

// Labels for an activity's status and room left, used as tags on
// <ActivityCard> and as text in <ActivityPreview>
export type ActivityTag = { label: string; type: TagType };

// How the logged-in user relates to it, each its own brown tone
const STATUS_TAGS: Record<NonNullable<ParticipationStatus>, ActivityTag> = {
	owner: { label: "Yours", type: "dark" },
	accepted: { label: "Joined", type: "brown" },
	pending: { label: "Requested", type: "taupe" },
	declined: { label: "Declined", type: "faded" },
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
	if (full) return { label: "Full", type: "interest" };
	if (max_participants === null) return { label: "Open to all", type: "beige" };
	const left = max_participants - participantCount;
	return {
		label: `${left} ${left === 1 ? "spot" : "spots"} left`,
		type: "info",
	};
};
