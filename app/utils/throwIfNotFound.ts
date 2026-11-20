// A 404 from the API gets the real 404 page (error.vue), like an unknown URL.
// Call it in a page's setup, right after loading its data
// Usage: throwIfNotFound(error, "Activity not found");

export const throwIfNotFound = (
	error: Ref<{ status?: number } | null | undefined>,
	text: string,
) => {
	if (error.value?.status === 404) {
		throw createError({ status: 404, statusText: text, fatal: true });
	}
};
