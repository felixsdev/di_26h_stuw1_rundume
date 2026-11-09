// Fields of the activity form: the body of POST /api/activities and
// PATCH /api/activities/:slug

import type { MOOD_FIELDS } from "#shared/utils/moods";

export type ActivityInput = {
	name: string;
	description: string;
	categoryIds: string[];
} & Record<(typeof MOOD_FIELDS)[number]["key"], number>;
