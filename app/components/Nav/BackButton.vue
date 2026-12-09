<script setup lang="ts">
// Back button: goes back in history when the previous page belongs to the app,
// otherwise (first page in the tab, opened directly or from a link, or right
// after signing in) links to `to`.
// A round icon-only paper button, like the profile button on the other side.
// close: an × instead of the chevron, for forms
const props = defineProps<{ to: string; close?: boolean }>();

const router = useRouter();
const route = useRoute();

// The sign-in pages: a page reached by signing in links to `to` instead of
// going back to them (they would show the onboarding or the login form again)
const AUTH_PAGES = ["/onboarding", "/login", "/register"];
const isAuthPage = (path: string) => AUTH_PAGES.includes(path.split("?")[0]!);

// history.state.back is the previous in-app path (Vue Router), null on the
// tab's first app page. Only known in the browser, so the server renders the
// link. Without `to`, a button is rendered and the click goes back
// On a sign-in page, back only to a page the user can open: a page that needs
// a login (middleware/auth.ts) would send them straight back here, so they
// could never leave. Those, and other sign-in pages, link to `to` instead
const { user } = useAuth();
const needsLogin = (path: string) =>
	[router.resolve(path).meta.middleware].flat().includes("auth");

const canGoBack = ref(false);
onMounted(() => {
	const back = router.options.history.state.back;
	if (typeof back !== "string") return;
	canGoBack.value = isAuthPage(route.path)
		? !isAuthPage(back) && !(needsLogin(back) && !user.value)
		: !isAuthPage(back);
});

// Fallback: if going back still ends on a sign-in page (another guard sent
// the user back), go to `to`
const goBack = () => {
	const fromAuthPage = isAuthPage(route.path);
	router.back();
	if (!fromAuthPage) return;
	setTimeout(() => {
		if (isAuthPage(router.currentRoute.value.path)) router.replace(props.to);
	}, 500);
};

const NuxtLink = resolveComponent("NuxtLink");
</script>

<template>
	<component
		:is="canGoBack ? 'button' : NuxtLink"
		:to="canGoBack ? undefined : to"
		:type="canGoBack ? 'button' : undefined"
		:aria-label="close ? $t('common.close') : $t('common.back')"
		class="inline-flex size-11 hover-grow cursor-pointer items-center justify-center rounded-pill bg-paper text-ink focus-visible:outline-2 focus-visible:outline-ink"
		@click="canGoBack && goBack()"
	>
		<Icon :name="close ? 'nav:close' : 'nav:back'" class="size-6" />
	</component>
</template>
