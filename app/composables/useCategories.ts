// Wraps /api/categories, so pages don't need to know the URLs.
// Explicit keys, so all pages fetching the same URL share the same data.
// staleWhileRevalidate: a page seen before opens right away with its last data.
//
// Usage:
//   const { categories, error } = await useCategories();
//   const { category, error } = await useCategory(() => route.params.slug);

export const useCategories = async () => {
	const { data: categories, error } = await useFetch("/api/categories", {
		key: "categories",
		getCachedData: staleWhileRevalidate,
	});
	return { categories, error };
};

// Pass a getter, so the data is refetched when the slug changes
export const useCategory = async (slug: MaybeRefOrGetter<string>) => {
	const { data: category, error } = await useFetch(
		() => `/api/categories/${toValue(slug)}`,
		{
			key: () => `category-${toValue(slug)}`,
			getCachedData: staleWhileRevalidate,
		},
	);
	return { category, error };
};
