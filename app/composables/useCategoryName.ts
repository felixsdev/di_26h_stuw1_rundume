// A category's name in the app's language, by its slug (categoryNames.<slug>
// in i18n/locales/). The database keeps the English name, used when a new
// category has no translation yet. Call it in setup, use the function anywhere
// (templates, computeds, useHead)
// useSortCategories: a copy of a list, alphabetical by that name in the
// app's language (the API sends categories unsorted)
// Usage:
//   const categoryName = useCategoryName();
//   {{ categoryName(category) }}
//   const sortCategories = useSortCategories();
//   const sorted = computed(() => sortCategories(categories.value ?? []));

type Named = Pick<CategorySummary, "slug" | "name">;

export const useCategoryName = () => {
	const { t, te } = useNuxtApp().$i18n;
	return (category: Named) => {
		const key = `categoryNames.${category.slug}`;
		return te(key) ? t(key) : category.name;
	};
};

export const useSortCategories = () => {
	const categoryName = useCategoryName();
	const { localeProperties } = useNuxtApp().$i18n;
	return <T extends Named>(categories: T[]) =>
		[...categories].sort((a, b) =>
			categoryName(a).localeCompare(
				categoryName(b),
				localeProperties.value.language,
			),
		);
};
