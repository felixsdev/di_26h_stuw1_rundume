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
	// Where it happens, picked on the map. Required (the API refuses null)
	lat: number;
	lng: number;
	// Cover icon (activityIcons.ts) on its pastel color. null = the cover is a photo,
	// which goes up separately once the activity is saved
	icon: string | null;
	// Group activity: the group's slug (a group the user is in; editing can
	// move it), null = none. membersOnly: only that group's members see it
	groupSlug: string | null;
	membersOnly: boolean;
} & Record<MoodKey, number>;

// A pin on the Discover map: /api/activities/map. The moods feed the mood
// filter, the summary, description and requires_approval the preview card
// (ActivityPreview)
export type ActivityMapPoint = ActivitySummary &
	Pick<Tables<"activities">, MoodKey | "description" | "requires_approval"> & {
		lat: number;
		lng: number;
	};

// Mood filter on Discover: the level picked per mood. 0 = any level
export type MoodFilter = Record<MoodKey, number>;

// Header filters on Discover, /categories and category pages (FilterChips),
// see useActivityFilter.
// place: the center of the search, null = anywhere. radius in km.
// when: a preset or "day" (then day is a date key "YYYY-MM-DD"), null = any date
export type FilterPlace = { name: string; lng: number; lat: number };
export type ActivityWhen = "today" | "tomorrow" | "weekend" | "week" | "day";
export type ActivityFilter = {
	place: FilterPlace | null;
	radius: number;
	when: ActivityWhen | null;
	day: string | null;
};

// What the header filters need to know about an activity. lat/lng null = no
// location (hidden while a place is set)
export type FilterableActivity = Pick<
	Tables<"activities">,
	"starts_at" | "lat" | "lng"
>;

// How the logged-in user relates to an activity. null: not at all (or logged out)
export type ParticipationStatus =
	"owner" | "accepted" | "pending" | "declined" | null;

// An activity in a list: /api/calendar, /api/categories/:slug.
// status and full drive the tags on ActivityCard.
// max_participants: null = no limit
export type ActivitySummary = Pick<
	Tables<"activities">,
	"id" | "name" | "slug" | "starts_at" | "ends_at" | "max_participants" | "icon"
> & {
	// Accepted participants, the creator included
	participantCount: number;
	// It has started: nobody can join, the owner can't change it anymore
	isOver: boolean;
	status: ParticipationStatus;
	// Has a limit and every spot is taken
	full: boolean;
	// Public URL of its photo. Without one: its icon (null = none, gray placeholder)
	photo: string | null;
};

// An activity on a category page: /api/categories/:slug. Its categories
// (the page's own included) feed the filter chips, the location the header
// filter
export type CategoryActivity = ActivitySummary &
	Pick<Tables<"activities">, "lat" | "lng"> & {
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
	| "icon"
	| MoodKey
> & {
	// It has started: nobody can join, the owner can't change it anymore.
	// Decided on the server, so the server-rendered page and the browser agree
	isOver: boolean;
	// It has ended (ends_at, else an hour after the start: activityEnd)
	isFinished: boolean;
	// True if the logged-in user created it (the owner id itself is not sent)
	isOwner: boolean;
	categories: CategorySummary[];
	// Accepted participants, the creator included
	participantCount: number;
	// Has a limit and every spot is taken
	full: boolean;
	// The logged-in user's own row (null when logged out, or none yet)
	myStatus: ParticipationStatus;
	// Creator, then who joined (empty when logged out)
	participants: Participant[];
	// Usernames of those the viewer blocked among them, so Join warns first.
	// Empty when logged out or once they're in it themselves. Never who
	// blocked the viewer (server/utils/blocks.ts)
	blocked: string[];
	// The creator, shown in "Organized by" (null when logged out, or if their
	// row is missing)
	organizer:
		| (Pick<Tables<"profiles">, "username" | "location"> & {
				photo: string | null;
		  })
		| null;
	// Public URL of its photo. Without one: its icon (null = none, gray placeholder)
	photo: string | null;
	// The group it was posted in (null = none, or a private group the viewer
	// isn't in). membersOnly: only that group's members see it
	group: { slug: string; name: string } | null;
	membersOnly: boolean;
};
