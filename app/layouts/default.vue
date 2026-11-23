<script setup lang="ts">
// background: "brown" for pages in the colored look (so far only /categories and category pages),
// set with definePageMeta({ layout: { name: "default", props: { background: "brown" } } })
const props = defineProps<{ background?: "brown" }>();

// Same color on <html>, so overscrolling (pulling past the top or bottom)
// shows brown instead of the browser's white
useHead({
	htmlAttrs: {
		class: computed(() => (props.background === "brown" ? "bg-brown" : "")),
	},
});
</script>

<template>
	<!-- Shell of every page, and of the error page (app.vue and error.vue).
	     --page-bg: the page color, used to tint the glass header (NavHeader) -->
	<div
		class="min-h-dvh pb-(--nav-height)"
		:class="
			props.background === 'brown'
				? 'bg-brown text-cream [--page-bg:var(--color-brown)]'
				: 'bg-gray-50 text-gray-950 [--page-bg:var(--color-gray-50)]'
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
