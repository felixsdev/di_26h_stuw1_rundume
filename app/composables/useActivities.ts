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
// Lazy by default (LoadOptions): a new page opens right away and shows a
// skeleton until its data is there. Edit pages pass { lazy: false }, since
// they fill their fields from the data in setup.
//
// Usage:
//   const { activities, error } = await useCalendar();
//   const { activities, error, load, loadMore, hasMore, loadingMore } = usePastCalendar();
//   const { points, error } = await useActivityMap();
//   const { activity, error, refresh } = await useActivity(() => route.params.slug);
//   const { activity, error } = await useActivity(slug, { lazy: false });
//   const { createActivity, updateActivity, deleteActivity, saveActivityPhoto } = useActivityActions();
//   const { join, leave, acceptRequest, declineRequest } = useParticipationActions();

// lazy: false waits for the data before the page opens (what await does
// without lazy). Docs: https://nuxt.com/docs/4.x/api/composables/use-fetch
export type LoadOptions = { lazy?: boolean };

// Returns the upcoming activities the logged-in user created, joined or asked
// to join, soonest first
export const useCalendar = async ({ lazy = true }: LoadOptions = {}) => {
	const { data: activities, error } = await useFetch(dataKeys.calendar.url, {
		key: dataKeys.calendar.key,
		lazy,
		getCachedData: staleWhileRevalidate,
	});
	return { activities, error };
};

// The ones that have started, latest first, CALENDAR_PAGE at a time (the
// calendar's Past tab). Nothing loads until load() (the tab opens);
// loadMore() appends the next page, hasMore is false once the last came.
// Errors of loadMore are thrown; use apiErrorMessage() to display them
export const usePastCalendar = () => {
	const {
		data: activities,
		error,
		execute,
	} = useFetch(dataKeys.calendarPast.url, {
		key: dataKeys.calendarPast.key,
		query: { past: "1" },
		lazy: true,
		immediate: false,
		getCachedData: staleWhileRevalidate,
	});

	// The last page came back short (or empty)
	const exhausted = ref(false);
	const loadingMore = ref(false);
	const hasMore = computed(
		() =>
			!exhausted.value &&
			!!activities.value?.length &&
			activities.value.length % CALENDAR_PAGE === 0,
	);
	// A reload brings only the first page again
	watch(activities, (list) => {
		if ((list?.length ?? 0) <= CALENDAR_PAGE) exhausted.value = false;
	});

	// Once: kept data shows right away (staleWhileRevalidate)
	const load = () => {
		if (activities.value === undefined) return execute();
	};

	const loadMore = async () => {
		const list = activities.value;
		const last = list?.at(-1);
		if (!list || !last || loadingMore.value) return;
		loadingMore.value = true;
		try {
			const more = await $fetch(dataKeys.calendarPast.url, {
				query: { past: "1", before: last.starts_at },
			});
			if (more.length < CALENDAR_PAGE) exhausted.value = true;
			// Replaced, not pushed: useFetch data is shallow
			if (more.length) activities.value = [...list, ...more];
		} finally {
			loadingMore.value = false;
		}
	};

	return { activities, error, load, loadMore, hasMore, loadingMore };
};

// Upcoming activities with a location, as pins for the Discover map
export const useActivityMap = async ({ lazy = true }: LoadOptions = {}) => {
	const { data: points, error } = await useFetch(dataKeys.activityMap.url, {
		key: dataKeys.activityMap.key,
		lazy,
		getCachedData: staleWhileRevalidate,
	});
	return { points, error };
};

// Pass a getter, so the data is refetched when the slug changes.
// Typed by hand: the URL pattern also matches /api/activities/map, so Nuxt
// would guess the response could be either
export const useActivity = async (
	slug: MaybeRefOrGetter<string>,
	{ lazy = true }: LoadOptions = {},
) => {
	const {
		data: activity,
		error,
		refresh,
	} = await useFetch<ActivityDetail>(
		() => dataKeys.activity(toValue(slug)).url,
		{
			key: () => dataKeys.activity(toValue(slug)).key,
			lazy,
			getCachedData: staleWhileRevalidate,
		},
	);
	// refresh: load again after joining or leaving
	return { activity, error, refresh };
};

// Drops an activity's kept data (e.g. preloaded from a link), so its page
// loads fresh next time. For changes made while that page isn't open
export const forgetActivity = (slug: string) =>
	clearNuxtData(dataKeys.activity(slug).key);

// Loads the Discover map's pins again, e.g. after joining from its preview card
export const refreshActivityMap = () =>
	refreshNuxtData(dataKeys.activityMap.key);

// The activity as an .ics file, for a plain link ("Add to calendar"): the
// browser hands it to the device's calendar app
export const activityCalendarUrl = (slug: string) =>
	`/api/activities/${encodeURIComponent(slug)}/calendar`;

// Uses $fetch instead of useFetch, since these run on user interaction.
// Errors are thrown; use apiErrorMessage() to display them
// Typed as a plain string: the URL pattern also matches the GET-only
// /api/activities/map, so Nuxt would only allow GET on it
const activityUrl = (slug: string): string => `/api/activities/${slug}`;

export const useActivityActions = () => {
	// Returns { slug } of the new activity. A group's page lists it, so a
	// loaded group shows it right away
	const createActivity = async (values: ActivityInput) => {
		const created = await $fetch("/api/activities", {
			method: "POST",
			body: values,
		});
		if (values.groupSlug)
			await refreshNuxtData(dataKeys.group(values.groupSlug).key);
		return created;
	};

	// Refreshes the loaded activity, so the detail page shows the changes
	const updateActivity = async (slug: string, values: ActivityInput) => {
		await $fetch(activityUrl(slug), { method: "PATCH", body: values });
		await refreshNuxtData(dataKeys.activity(slug).key);
	};

	const deleteActivity = (slug: string) =>
		$fetch(activityUrl(slug), { method: "DELETE" });

	// Uploads, removes or (undefined) keeps the photo, then refreshes the
	// loaded activity like updateActivity
	const saveActivityPhoto = async (slug: string, change: PhotoChange) => {
		if (change === undefined) return;
		await (change
			? $fetch(`${activityUrl(slug)}/photo`, {
					method: "PUT",
					body: photoForm(change),
				})
			: $fetch(`${activityUrl(slug)}/photo`, { method: "DELETE" }));
		await refreshNuxtData(dataKeys.activity(slug).key);
	};

	return { createActivity, updateActivity, deleteActivity, saveActivityPhoto };
};

// Joining and leaving an activity. The owner answers requests (from
// /notifications).
// Errors are thrown, as in useActivityActions
export const useParticipationActions = () => {
	// Both change the calendar, which usually isn't open then (e.g. joining
	// from the map), so refreshNuxtData wouldn't reach it and its kept
	// (maybe just preloaded) data would show. Dropped, so it loads fresh
	const forgetCalendar = () =>
		clearNuxtData([dataKeys.calendar.key, dataKeys.calendarPast.key]);

	// Joins right away, or sends a request when the owner accepts each one.
	// The optional message only goes with a request
	const join = async (slug: string, message?: string) => {
		const result = await $fetch(`/api/activities/${slug}/participation`, {
			method: "POST",
			body: { message },
		});
		forgetCalendar();
		return result;
	};

	// Leaves, or takes back a pending request
	const leave = async (slug: string) => {
		await $fetch(`/api/activities/${slug}/participation`, {
			method: "DELETE",
		});
		forgetCalendar();
	};

	// participantId: a pending join request (id from /api/notifications)
	const acceptRequest = (participantId: string) =>
		$fetch(`/api/requests/${participantId}/accept`, { method: "POST" });

	// The row stays as declined, so the same person can't ask again.
	// The optional message is shown to the person who asked
	const declineRequest = (participantId: string, message?: string) =>
		$fetch(`/api/requests/${participantId}/decline`, {
			method: "POST",
			body: { message },
		});

	return { join, leave, acceptRequest, declineRequest };
};
