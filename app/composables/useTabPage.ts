// For the bottom nav's tab pages, which stay alive while hidden
// (definePageMeta keepalive), like the tabs of a native app: coming back
// shows the page as it was left, at the same scroll position, while its data
// refreshes in the background (keys, no skeleton). Needs scrollToTop: false,
// so Nuxt doesn't scroll on top of it. Switching ?tab= isn't leaving the
// page, so it keeps its scroll. Call it before any await in the page.
// active: false while the page is hidden (e.g. to stop Realtime)
// Docs: https://nuxt.com/docs/4.x/api/utils/define-page-meta
//
//   definePageMeta({ keepalive: true, scrollToTop: false });
//   useTabPage([dataKeys.calendar.key]);
//   const { active } = useTabPage();
export const useTabPage = (keys: string[] = []) => {
	const active = ref(true);
	let top = 0;
	let shown = false;

	onBeforeRouteLeave(() => {
		top = window.scrollY;
	});
	onActivated(() => {
		active.value = true;
		window.scrollTo({ top });
		if (shown && keys.length) refreshNuxtData(keys);
		shown = true;
	});
	onDeactivated(() => {
		active.value = false;
	});

	return { active };
};
