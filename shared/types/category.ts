// Category types shared by the API (server/api) and the pages

import type { Tables } from "#shared/types/database.types";

// A category in a list: /api/categories, and inside an activity or category page
export type CategorySummary = Pick<
	Tables<"categories">,
	"id" | "name" | "slug" | "icon"
>;

// A category on /categories: how many of its activities haven't started yet
export type CategoryWithCount = CategorySummary & { upcoming: number };
