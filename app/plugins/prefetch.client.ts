// Loads a page's data before it opens. NuxtLink already preloads the page's
// code (when the link is visible), this adds its API data:
// - any link to a page in ROUTES, on touch, hover or focus (a tap is then
//   ~100-300 ms ahead)
// - the tab pages (bottom nav), once the browser is idle after loading
// The data goes where useFetch keeps it (payload.data, under the same key as
// the composables), so the page opens with it right away (staleWhileRevalidate,
// which skips its background refresh for data preloaded just now).
// Errors are ignored: the page then just loads as usual.
// Docs: https://nuxt.com/docs/4.x/guide/directory-structure/app/plugins

// Path → [useFetch key, API URL]. The keys must match the composables
// (useActivities.ts, useCategories.ts, useChat.ts, useProfile.ts,
// useFriends.ts, useNotifications.ts)
type Request = [key: string, url: string];
const ROUTES: [RegExp, (param: string) => Request[]][] = [
	[/^\/$/, () => [["activity-map", "/api/activities/map"]]],
	[/^\/categories$/, () => [["categories", "/api/categories"]]],
	[/^\/calendar$/, () => [["calendar", "/api/calendar"]]],
	[
		/^\/chats$/,
		() => [
			["chats", "/api/chats"],
			["chats-direct", "/api/direct"],
		],
	],
	[
		/^\/categories\/([^/]+)$/,
		(slug) => [[`category-${slug}`, `/api/categories/${slug}`]],
	],
	[
		/^\/chats\/direct\/([^/]+)$/,
		(name) => [[`direct-${name}`, `/api/direct/${encodeURIComponent(name)}`]],
	],
	[/^\/chats\/([^/]+)$/, (slug) => [[`chat-${slug}`, `/api/chats/${slug}`]]],
	[/^\/notifications$/, () => [["notifications", "/api/notifications"]]],
	[
		/^\/users\/([^/]+)\/friends$/,
		(name) => [
			[`friends-${name}`, `/api/users/${encodeURIComponent(name)}/friends`],
		],
	],
	[
		/^\/users\/([^/]+)$/,
		(name) => [[`user-${name}`, `/api/users/${encodeURIComponent(name)}`]],
	],
	// Not /activities/new
	[
		/^\/activities\/(?!new$)([^/]+)(?:\/edit)?$/,
		(slug) => [[`activity-${slug}`, `/api/activities/${slug}`]],
	],
];

// Pages that need a login: logged out, their API only answers 401
const LOGIN_ONLY = /^\/(calendar|chats|users|notifications|friends)(\/|$)/;
const TABS = ["/", "/categories", "/calendar", "/chats"];

// The browser's data saver is on (not typed in lib.dom yet)
const saveData = () =>
	(navigator as { connection?: { saveData?: boolean } }).connection
		?.saveData === true;

export default defineNuxtPlugin((nuxtApp) => {
	const user = useSupabaseUser();
	const loading = new Set<string>();

	const load = ([key, url]: Request) => {
		if (nuxtApp.payload.data[key] !== undefined || loading.has(key)) return;
		loading.add(key);
		$fetch(url)
			.then((data) => {
				nuxtApp.payload.data[key] = data;
				markFresh(key);
			})
			.catch(() => {})
			.finally(() => loading.delete(key));
	};

	const prefetch = (path: string) => {
		if (saveData() || (LOGIN_ONLY.test(path) && !user.value)) return;
		for (const [pattern, requests] of ROUTES) {
			const match = pattern.exec(path);
			if (!match) continue;
			const param = match[1] ? decodeURIComponent(match[1]) : "";
			requests(param).forEach(load);
			return;
		}
	};

	// Links to our own pages (NuxtLink renders a plain <a href>)
	const onIntent = (event: Event) => {
		const link = (event.target as Element | null)?.closest?.("a[href]");
		if (!(link instanceof HTMLAnchorElement)) return;
		if (link.origin !== location.origin || link.pathname === location.pathname)
			return;
		prefetch(link.pathname);
	};
	for (const type of ["pointerover", "touchstart", "focusin"]) {
		document.addEventListener(type, onIntent, { passive: true });
	}

	nuxtApp.hook("app:mounted", () => {
		const idle =
			window.requestIdleCallback ??
			((run: () => void) => setTimeout(run, 1000));
		idle(() => TABS.forEach(prefetch));
		// After logging in, the tabs that need a login
		watch(user, (now) => now && idle(() => TABS.forEach(prefetch)));
	});
});
