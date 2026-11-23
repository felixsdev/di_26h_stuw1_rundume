// Wraps /api/activities and /api/calendar, so pages don't need to know the URLs.
// Fetching and mutating are split, so a page that only saves fetches nothing.
// Navigation after an action is up to the page.
// The login cookie goes along, so the API knows the user.
//
// Explicit keys, so actions can refresh the data after a change. Otherwise the
// page you go back to reuses the old data: the edit page shares it and is
// still mounted while the next page sets up, so Nuxt doesn't fetch again.
// staleWhileRevalidate: a page seen before opens right away with its last data,
// then loads fresh data in the background.
//
// Usage:
//   const { activities, now, error } = await useCalendar();
//   const { points, error } = await useActivityMap();
//   const { activity, error, refresh } = await useActivity(() => route.params.slug);
//   const { createActivity, updateActivity, deleteActivity } = useActivityActions();
//   const { join, leave, removeParticipant, acceptRequest, declineRequest } = useParticipationActions();

// Returns the activities the logged-in user created, joined or asked to join,
// soonest first. now: the time of the request as an ISO string, taken on the
// server and reused in the browser, so day headings like "Today" match
export const useCalendar = async () => {
	const { data: activities, error } = await useFetch("/api/calendar", {
		key: "calendar",
		getCachedData: staleWhileRevalidate,
	});
	const now = useState("calendar-now", () => new Date().toISOString());
	return { activities, now, error };
};

// Upcoming activities with a location, as pins for the Discover map
export const useActivityMap = async () => {
	const { data: points, error } = await useFetch("/api/activities/map", {
		key: "activity-map",
		getCachedData: staleWhileRevalidate,
	});
	return { points, error };
};

const activityKey = (slug: string) => `activity-${slug}`;

// Pass a getter, so the data is refetched when the slug changes.
// Typed by hand: the URL pattern also matches /api/activities/map, so Nuxt
// would guess the response could be either
export const useActivity = async (slug: MaybeRefOrGetter<string>) => {
	const {
		data: activity,
		error,
		refresh,
	} = await useFetch<ActivityDetail>(() => `/api/activities/${toValue(slug)}`, {
		key: () => activityKey(toValue(slug)),
		getCachedData: staleWhileRevalidate,
	});
	// refresh: load again after joining, leaving or removing someone
	return { activity, error, refresh };
};

// Uses $fetch instead of useFetch, since these run on user interaction.
// Errors are thrown; use apiErrorMessage() to display them
// Typed as a plain string: the URL pattern also matches the GET-only
// /api/activities/map, so Nuxt would only allow GET on it
const activityUrl = (slug: string): string => `/api/activities/${slug}`;

export const useActivityActions = () => {
	const createActivity = (values: ActivityInput) =>
		$fetch("/api/activities", { method: "POST", body: values });

	// Refreshes the loaded activity, so the detail page shows the changes
	const updateActivity = async (slug: string, values: ActivityInput) => {
		await $fetch(activityUrl(slug), { method: "PATCH", body: values });
		await refreshNuxtData(activityKey(slug));
	};

	const deleteActivity = (slug: string) =>
		$fetch(activityUrl(slug), { method: "DELETE" });

	return { createActivity, updateActivity, deleteActivity };
};

// Joining and leaving an activity. The owner answers requests and removes
// someone who joined.
// Errors are thrown, as in useActivityActions
export const useParticipationActions = () => {
	// Joins right away, or sends a request when the owner accepts each one.
	// The optional message only goes with a request
	const join = (slug: string, message?: string) =>
		$fetch(`/api/activities/${slug}/participation`, {
			method: "POST",
			body: { message },
		});

	// Leaves, or takes back a pending request
	const leave = (slug: string) =>
		$fetch(`/api/activities/${slug}/participation`, { method: "DELETE" });

	const removeParticipant = (slug: string, participantId: string) =>
		$fetch(`/api/activities/${slug}/participants/${participantId}`, {
			method: "DELETE",
		});

	// participantId: a pending row from the owner's participants list
	const acceptRequest = (participantId: string) =>
		$fetch(`/api/requests/${participantId}/accept`, { method: "POST" });

	// The row stays as declined, so the same person can't ask again.
	// The optional message is shown to the person who asked
	const declineRequest = (participantId: string, message?: string) =>
		$fetch(`/api/requests/${participantId}/decline`, {
			method: "POST",
			body: { message },
		});

	return { join, leave, removeParticipant, acceptRequest, declineRequest };
};
