// A 404 from the API gets the real 404 page (error.vue), like an unknown URL.
// Call it in a page's setup, right after loading its data.
// The data is lazy (see useActivities.ts): on the server and with cached data
// the error is known right away and thrown, otherwise it comes once the page
// is open, then showError shows the same page
// Docs: https://nuxt.com/docs/4.x/api/utils/show-error
// Usage: throwIfNotFound(error, "Activity not found");

export const throwIfNotFound = (
	error: Ref<{ status?: number } | null | undefined>,
	text: string,
) => {
	const notFound = () =>
		createError({ status: 404, statusText: text, fatal: true });
	if (error.value?.status === 404) throw notFound();
	watch(error, (value) => {
		if (value?.status === 404) showError(notFound());
	});
};
