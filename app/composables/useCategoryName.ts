// A category's name in the app's language, by its slug (categoryNames.<slug>
// in i18n/locales/). The database keeps the English name, used when a new
// category has no translation yet. Call it in setup, use the function anywhere
// (templates, computeds, useHead)
// Usage:
//   const categoryName = useCategoryName();
//   {{ categoryName(category) }}

export const useCategoryName = () => {
	const { t, te } = useNuxtApp().$i18n;
	return (category: Pick<CategorySummary, "slug" | "name">) => {
		const key = `categoryNames.${category.slug}`;
		return te(key) ? t(key) : category.name;
	};
};
