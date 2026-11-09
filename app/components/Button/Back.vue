<script setup lang="ts">
// Back button: goes back in history when the previous page belongs to the app,
// otherwise (page opened directly, e.g. from a link or a reload) links to `to`.
// Styling comes from ButtonApp
defineProps<{ to: string }>();

const router = useRouter();

// Vue Router keeps the previous in-app path in history.state.back (null on the
// first page). Only readable in the browser, so the server renders the link
const canGoBack = ref(false);
onMounted(() => {
	canGoBack.value = !!router.options.history.state.back;
});
</script>

<template>
	<ButtonApp v-if="canGoBack" @click="router.back()">
		<Icon name="lucide:arrow-left" class="size-4" />
		<span>Back</span>
	</ButtonApp>
	<ButtonApp v-else :to="to">
		<Icon name="lucide:arrow-left" class="size-4" />
		<span>Back</span>
	</ButtonApp>
</template>
