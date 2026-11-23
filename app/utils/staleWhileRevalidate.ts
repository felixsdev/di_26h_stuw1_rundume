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
	if (cached !== undefined && !nuxtApp.isHydrating) {
		setTimeout(() => refreshNuxtData(key));
	}
	return cached;
};
