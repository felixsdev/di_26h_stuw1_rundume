// Mood columns of an activity and their labels, shared so the forms, the
// detail page and the API use the same list. Range: MOOD_MIN–MOOD_MAX in limits.ts

export const MOOD_FIELDS = [
	{ key: "mood_energy", label: "Energy" },
	{ key: "mood_social", label: "Social" },
	{ key: "mood_adventure", label: "Adventure" },
] as const;
