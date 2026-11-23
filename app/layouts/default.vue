<script setup lang="ts">
// Every page is cream (main.css), except /categories: dark, set with
// definePageMeta({ layout: { name: "default", props: { background: "brown" } } })
const props = defineProps<{ background?: "brown" }>();

// Same color on <html>, so overscrolling (pulling past the top or bottom)
// shows it too
useHead({
	htmlAttrs: {
		class: computed(() => (props.background === "brown" ? "bg-brown" : "")),
	},
});
</script>

<template>
	<!-- Shell of every page, and of the error page (app.vue and error.vue).
	     Page color and text color come from <html> (main.css) -->
	<div
		class="min-h-dvh pb-(--nav-height)"
		:class="
			background === 'brown' && 'text-cream [--page-bg:var(--color-brown)]'
		"
	>
		<NuxtRouteAnnouncer />
		<!-- Page padding lives here; each page's root is a space-y-4 stack -->
		<main class="px-4 py-6">
			<slot />
		</main>
		<NavBottom />
	</div>
</template>
