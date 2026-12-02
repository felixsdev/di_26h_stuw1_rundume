// No pinch zoom. iOS Safari ignores user-scalable=no in the viewport
// (nuxt.config.ts), but its pinch starts with a "gesturestart" event that can
// be cancelled. The map handles its own pinch with touch events, so it still zooms.
// Docs: https://nuxt.com/docs/4.x/guide/directory-structure/app/plugins
export default defineNuxtPlugin(() => {
	for (const type of ["gesturestart", "gesturechange", "gestureend"]) {
		document.addEventListener(type, (event) => event.preventDefault(), {
			passive: false,
		});
	}
});
