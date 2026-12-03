// The open tab of a page's UiTabs, kept in the URL (?tab=…, left out for the
// first tab). Switching replaces the history entry, so going back to the page
// (back button, browser back) opens the tab that was open, and a reload too.
// Docs: https://nuxt.com/docs/4.x/api/utils/navigate-to
//
//   const tab = useTab(["upcoming", "past"]);
//   <UiTabs v-model="tab" …>
export const useTab = <T extends string>(values: readonly [T, ...T[]]) => {
	const route = useRoute();
	return computed<T>({
		get: () => {
			const tab = route.query.tab;
			return values.includes(tab as T) ? (tab as T) : values[0];
		},
		set: (tab) =>
			navigateTo(
				{
					path: route.path,
					query: {
						...route.query,
						tab: tab === values[0] ? undefined : tab,
					},
				},
				{ replace: true },
			),
	});
};
