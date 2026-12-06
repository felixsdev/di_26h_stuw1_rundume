// The time the page was opened, as an ISO string. Taken on the server and
// reused in the browser, so "Today" and the times match after hydration.
// key: a name per page or component (stored as "<key>-now")
// Docs: https://nuxt.com/docs/4.x/api/composables/use-state
// Usage: const now = useNow("calendar");
export const useNow = (key: string) =>
	useState(`${key}-now`, () => new Date().toISOString());
