<script setup lang="ts">
// Back button: goes back in history when the previous page belongs to the app,
// otherwise (first page in the tab, opened directly or from a link, or right
// after signing in) links to `to`.
// A round icon-only paper button, like the profile button on the other side.
// close: an × instead of the chevron, for forms
defineProps<{ to: string; close?: boolean }>();

const router = useRouter();
const route = useRoute();

// The sign-in pages: a page reached by signing in links to `to` instead of
// going back to them (they would show the onboarding or the login form again)
const AUTH_PAGES = ["/onboarding", "/login", "/register"];
const isAuthPage = (path: string) => AUTH_PAGES.includes(path.split("?")[0]!);

// history.state.back is the previous in-app path (Vue Router), null on the
// tab's first app page. Only known in the browser, so the server renders the
// link. Without `to`, a button is rendered and the click goes back
const canGoBack = ref(false);
onMounted(() => {
	const back = router.options.history.state.back;
	canGoBack.value =
		typeof back === "string" && (isAuthPage(route.path) || !isAuthPage(back));
});

const NuxtLink = resolveComponent("NuxtLink");
</script>

<template>
	<component
		:is="canGoBack ? 'button' : NuxtLink"
		:to="canGoBack ? undefined : to"
		:type="canGoBack ? 'button' : undefined"
		:aria-label="close ? $t('common.close') : $t('common.back')"
		class="inline-flex size-11 hover-grow cursor-pointer items-center justify-center rounded-pill bg-paper text-ink focus-visible:outline-2 focus-visible:outline-ink"
		@click="canGoBack && router.back()"
	>
		<Icon :name="close ? 'nav:close' : 'nav:back'" class="size-6" />
	</component>
</template>
