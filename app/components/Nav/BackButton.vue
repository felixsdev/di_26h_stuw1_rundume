<script setup lang="ts">
// Back button: goes back in history when the previous page belongs to the app,
// otherwise (first page in the tab, opened directly or from a link) links to `to`.
// Styling comes from UiButton
defineProps<{ to: string }>();

const router = useRouter();

// history.state.back is the previous in-app path (Vue Router), null on the
// tab's first app page. Only known in the browser, so the server renders the
// link. Without `to`, UiButton renders a button and the click goes back
const canGoBack = ref(false);
onMounted(() => {
	canGoBack.value = typeof router.options.history.state.back === "string";
});
</script>

<template>
	<UiButton
		:to="canGoBack ? undefined : to"
		@click="canGoBack && router.back()"
	>
		<Icon name="lucide:arrow-left" class="size-4" />
		<span>Back</span>
	</UiButton>
</template>
