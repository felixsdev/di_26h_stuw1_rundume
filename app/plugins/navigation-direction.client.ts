// Which way a page change goes, for the page transition (View Transitions,
// experimental.viewTransition in nuxt.config, CSS in main.css). Sets
// data-nav on <html> before the transition starts:
// - "tab": to a tab page (bottom nav) by a link, a quick crossfade
// - "forward": deeper (list → activity, profile → friends), slides in from
//   the right
// - "back": history back (back button, browser back) or up to a shorter
//   path, slides in from the left
// Browser back and forward compare Vue Router's history position.
// Browsers without View Transitions keep the Vue crossfade (app.pageTransition);
// with them that one is off, so the page doesn't animate twice.
// Docs: https://nuxt.com/docs/4.x/getting-started/transitions#view-transitions-api-experimental

const TABS = ["/", "/categories", "/calendar", "/chats"];

const depth = (path: string) => path.split("/").filter(Boolean).length;
const position = () =>
	(window.history.state as { position?: number } | null)?.position ?? 0;

export default defineNuxtPlugin(() => {
	const router = useRouter();
	const viewTransitions = typeof document.startViewTransition === "function";

	// Set by the browser's back and forward (and router.back()), not by links
	let popped = false;
	window.addEventListener("popstate", () => (popped = true));
	let lastPosition = position();

	router.beforeEach((to, from) => {
		if (viewTransitions) {
			to.meta.pageTransition = false;
			to.meta.layoutTransition = false;
		}
		let direction: "tab" | "forward" | "back";
		if (popped) direction = position() < lastPosition ? "back" : "forward";
		else if (TABS.includes(to.path)) direction = "tab";
		else direction = depth(to.path) < depth(from.path) ? "back" : "forward";
		popped = false;
		document.documentElement.dataset.nav = direction;
	});

	router.afterEach(() => {
		lastPosition = position();
	});
});
