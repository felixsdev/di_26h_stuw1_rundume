// useFetch option for snappy navigation: a page you've seen before opens right
// away with its last data, which then refreshes in the background.
// Without it Nuxt drops the data when you leave a page and waits for the API
// again on every visit (the default getCachedData only reuses it while hydrating).
// refresh() and refreshNuxtData() still skip the cache and load fresh data,
// clearNuxtData() (sign out) forgets it.
// Docs: https://nuxt.com/docs/4.x/api/composables/use-fetch (getCachedData)
//
// Usage: useFetch("/api/...", { key: "...", getCachedData: staleWhileRevalidate });

import type { NuxtApp } from "#app";
import type { AsyncDataRefreshCause } from "#app/composables/asyncData";

// Data preloaded just now (app/plugins/prefetch.client.ts): key → when it came.
// Fresh enough to skip the background refresh, so hover + tap fetches once
const FRESH_FOR = 30_000;
const fetchedAt = new Map<string, number>();
export const markFresh = (key: string) => fetchedAt.set(key, Date.now());

export const staleWhileRevalidate = (
	key: string,
	nuxtApp: NuxtApp,
	ctx: { cause: AsyncDataRefreshCause },
) => {
	// An explicit refresh wants fresh data
	if (ctx.cause === "refresh:manual" || ctx.cause === "refresh:hook") return;
	const cached = nuxtApp.payload.data[key];
	// Data from the server render is fresh already. After that, show the old
	// data and load the new one once the page is open
	const fresh = Date.now() - (fetchedAt.get(key) ?? 0) < FRESH_FOR;
	if (cached !== undefined && !nuxtApp.isHydrating && !fresh) {
		setTimeout(() => refreshNuxtData(key));
	}
	return cached;
};

// Like staleWhileRevalidate, but refreshes in the background at most once
// per ms. For data shown on every page that rarely changes (the header's
// profile and bell count): the header is part of each page, so without this
// it would load again on every page change. Own changes still refresh it
// right away (refreshNuxtData after the action)
// Usage: useFetch("/api/...", { key: "...", getCachedData: revalidateAfter(60_000) });
const refreshedAt = new Map<string, number>();
// The header's data (profile, bell count): at most once a minute
export const HEADER_REFRESH = 60_000;
export const revalidateAfter =
	(ms: number) =>
	(key: string, nuxtApp: NuxtApp, ctx: { cause: AsyncDataRefreshCause }) => {
		if (ctx.cause === "refresh:manual" || ctx.cause === "refresh:hook") return;
		const cached = nuxtApp.payload.data[key];
		const now = Date.now();
		// Nothing kept (it loads now) or from the server render: fresh
		if (cached === undefined || nuxtApp.isHydrating) {
			refreshedAt.set(key, now);
			return cached;
		}
		const last = Math.max(refreshedAt.get(key) ?? 0, fetchedAt.get(key) ?? 0);
		if (now - last >= ms) {
			refreshedAt.set(key, now);
			setTimeout(() => refreshNuxtData(key));
		}
		return cached;
	};
