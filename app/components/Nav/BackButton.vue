<script setup lang="ts">
// Back button: goes back in history when the previous page belongs to the app,
// otherwise (first page in the tab, opened directly or from a link) links to `to`.
// A round icon-only paper button, like the profile button on the other side.
// close: an × instead of the chevron, for forms
defineProps<{ to: string; close?: boolean }>();

const router = useRouter();

// history.state.back is the previous in-app path (Vue Router), null on the
// tab's first app page. Only known in the browser, so the server renders the
// link. Without `to`, a button is rendered and the click goes back
const canGoBack = ref(false);
onMounted(() => {
	canGoBack.value = typeof router.options.history.state.back === "string";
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
