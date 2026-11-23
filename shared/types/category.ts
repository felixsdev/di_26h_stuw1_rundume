// Category types shared by the API (server/api) and the pages

import type { Tables } from "#shared/types/database.types";
import type { FilterableActivity } from "#shared/types/activity";

// A category in a list: /api/categories, and inside an activity or category page
export type CategorySummary = Pick<
	Tables<"categories">,
	"id" | "name" | "slug" | "icon"
>;

// A category on /categories, with its activities that haven't started yet
// (only what the header filters need, so the page counts the matching ones)
export type CategoryWithActivities = CategorySummary & {
	activities: FilterableActivity[];
};
