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
} & Record<MoodKey, number>;

// An activity in a list: /api/calendar, /api/categories/:slug
export type ActivitySummary = Pick<
	Tables<"activities">,
	"id" | "name" | "slug"
>;
