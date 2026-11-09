// Activity types shared by the API (server/api) and the pages

import type { MOOD_FIELDS } from "#shared/utils/moods";
import type { Tables } from "#shared/types/database.types";

// Mood columns: "mood_energy" | "mood_social" | "mood_adventure"
export type MoodKey = (typeof MOOD_FIELDS)[number]["key"];

// Fields of the activity form: the body of POST /api/activities and
// PATCH /api/activities/:slug
export type ActivityInput = {
	name: string;
	description: string;
	categoryIds: string[];
} & Record<MoodKey, number>;

// What POST and PATCH /api/activities send back
// (columns: ACTIVITY_FIELDS_SELECT in server/utils/activityFields.ts)
export type ActivityFields = Pick<
	Tables<"activities">,
	"id" | "name" | "slug" | "description" | MoodKey
>;

// An activity in a list: /api/calendar, /api/categories/:slug
export type ActivitySummary = Pick<
	Tables<"activities">,
	"id" | "name" | "slug"
>;
