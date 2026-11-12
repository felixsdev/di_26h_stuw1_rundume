// Wraps /api/activities and /api/calendar, so pages don't need to know the URLs.
// Fetching and mutating are split, so a page that only saves fetches nothing.
// Navigation after an action is up to the page.
// The login cookie goes along, so the API knows the user.
//
// Usage:
//   const { activities, error } = await useCalendar();
//   const { activity, error } = await useActivity(() => route.params.slug);
//   const { createActivity, updateActivity, deleteActivity } = useActivityActions();

// Returns the activities of the logged-in user
export const useCalendar = async () => {
	const { data: activities, error } = await useFetch("/api/calendar");
	return { activities, error };
};

// Pass a getter, so the data is refetched when the slug changes
export const useActivity = async (slug: MaybeRefOrGetter<string>) => {
	const { data: activity, error } = await useFetch(
		() => `/api/activities/${toValue(slug)}`,
	);
	return { activity, error };
};

// Uses $fetch instead of useFetch, since these run on user interaction.
// Errors are thrown; use apiErrorMessage() to display them
export const useActivityActions = () => {
	const createActivity = (values: ActivityInput) =>
		$fetch("/api/activities", { method: "POST", body: values });

	const updateActivity = (slug: string, values: ActivityInput) =>
		$fetch(`/api/activities/${slug}`, { method: "PATCH", body: values });

	const deleteActivity = (slug: string) =>
		$fetch(`/api/activities/${slug}`, { method: "DELETE" });

	return { createActivity, updateActivity, deleteActivity };
};
