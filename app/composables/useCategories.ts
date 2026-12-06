// Wraps /api/categories, so pages don't need to know the URLs.
// Explicit keys, so all pages fetching the same URL share the same data.
// staleWhileRevalidate: a page seen before opens right away with its last data.
// Lazy by default, see LoadOptions in useActivities.ts.
//
// Usage:
//   const { categories, error } = await useCategories();
//   const { category, error } = await useCategory(() => route.params.slug);

export const useCategories = async ({ lazy = true }: LoadOptions = {}) => {
	const { data: categories, error } = await useFetch(dataKeys.categories.url, {
		key: dataKeys.categories.key,
		lazy,
		getCachedData: staleWhileRevalidate,
	});
	return { categories, error };
};

// Pass a getter, so the data is refetched when the slug changes
export const useCategory = async (
	slug: MaybeRefOrGetter<string>,
	{ lazy = true }: LoadOptions = {},
) => {
	const { data: category, error } = await useFetch(
		() => dataKeys.category(toValue(slug)).url,
		{
			key: () => dataKeys.category(toValue(slug)).key,
			lazy,
			getCachedData: staleWhileRevalidate,
		},
	);
	return { category, error };
};
