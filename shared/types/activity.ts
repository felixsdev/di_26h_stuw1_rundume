// Activity types shared by the API (server/api) and the pages

import type { Tables } from "#shared/types/database.types";
import type { CategorySummary } from "#shared/types/category";
import type { Participant } from "#shared/types/participant";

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
	// Wall time in ACTIVITY_TIMEZONE, "YYYY-MM-DDTHH:mm" (see activityTime.ts)
	starts_at: string;
	// null = no end time
	ends_at: string | null;
	// Where it happens, picked on the map. Both null = no location
	lat: number | null;
	lng: number | null;
} & Record<MoodKey, number>;

// A pin on the Discover map: /api/activities/map. The moods feed the mood filter
export type ActivityMapPoint = Pick<
	Tables<"activities">,
	"name" | "slug" | "starts_at" | MoodKey
> & { lat: number; lng: number };

// Mood filter on Discover: the levels picked per mood. Empty = any level
export type MoodFilter = Record<MoodKey, number[]>;

// How the logged-in user relates to an activity. null: not at all (or logged out)
export type ParticipationStatus =
	"owner" | "accepted" | "pending" | "declined" | null;

// An activity in a list: /api/calendar, /api/categories/:slug.
// status and full drive the tags on ActivityCard.
// max_participants: null = no limit
export type ActivitySummary = Pick<
	Tables<"activities">,
	"id" | "name" | "slug" | "starts_at" | "ends_at" | "max_participants"
> & {
	// Accepted participants, the creator included
	participantCount: number;
	// It has started: nobody can join, the owner can't change it anymore
	isOver: boolean;
	status: ParticipationStatus;
	// Has a limit and every spot is taken
	full: boolean;
};

// An activity on a category page: /api/categories/:slug. Its categories
// (the page's own included) feed the filter chips
export type CategoryActivity = ActivitySummary & {
	categories: CategorySummary[];
};

// One activity: GET /api/activities/:slug
export type ActivityDetail = Pick<
	Tables<"activities">,
	| "name"
	| "slug"
	| "description"
	| "max_participants"
	| "requires_approval"
	| "starts_at"
	| "ends_at"
	| "lat"
	| "lng"
	| MoodKey
> & {
	// It has started: nobody can join, the owner can't change it anymore.
	// Decided on the server, so the server-rendered page and the browser agree
	isOver: boolean;
	// True if the logged-in user created it (the owner id itself is not sent)
	isOwner: boolean;
	categories: CategorySummary[];
	// Accepted participants, the creator included
	participantCount: number;
	// Has a limit and every spot is taken
	full: boolean;
	// The logged-in user's own row (null when logged out, or none yet)
	myStatus: ParticipationStatus;
	// What the owner wrote when declining the logged-in user's request
	declineMessage: string | null;
	// Creator, then (owner only) open requests, then who joined
	participants: Participant[];
};
