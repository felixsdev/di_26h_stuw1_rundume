// Activity types shared by the API (server/api) and the pages

import type { Tables } from "#shared/types/database.types";

// Mood columns of an activity, each between MOOD_MIN and MOOD_MAX (see limits.ts)
export type MoodKey = "mood_energy" | "mood_social" | "mood_adventure";

// Fields of the activity form: the body of POST /api/activities and
// PATCH /api/activities/:slug
export type ActivityInput = {
	name: string;
	description: string;
	categoryIds: string[];
	// null = no limit
	max_participants: number | null;
	// false: anyone joins right away, true: the owner accepts each request
	requires_approval: boolean;
} & Record<MoodKey, number>;

// How the logged-in user relates to an activity. null: not at all (or logged out)
export type ParticipationStatus =
	"owner" | "accepted" | "pending" | "declined" | null;

// An activity in a list: /api/calendar, /api/categories/:slug.
// status and full drive the tags on ActivityCard
export type ActivitySummary = Pick<
	Tables<"activities">,
	"id" | "name" | "slug"
> & {
	status: ParticipationStatus;
	// Has a limit and every spot is taken
	full: boolean;
};
