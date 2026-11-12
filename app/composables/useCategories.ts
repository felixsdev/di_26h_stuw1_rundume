// Wraps /api/categories, so pages don't need to know the URLs.
// useFetch generates its key from the call site, which is this file, so all
// pages fetching the same URL share the same data.
//
// Usage:
//   const { categories, error } = await useCategories();
//   const { category, error } = await useCategory(() => route.params.slug);

export const useCategories = async () => {
	const { data: categories, error } = await useFetch("/api/categories");
	return { categories, error };
};

// Pass a getter, so the data is refetched when the slug changes
export const useCategory = async (slug: MaybeRefOrGetter<string>) => {
	const { data: category, error } = await useFetch(
		() => `/api/categories/${toValue(slug)}`,
	);
	return { category, error };
};
