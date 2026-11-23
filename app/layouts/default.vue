<script setup lang="ts">
// background for pages in the colored look: "brown" (/categories) or "cream"
// (category pages), set with
// definePageMeta({ layout: { name: "default", props: { background: "brown" } } })
const props = defineProps<{ background?: "brown" | "cream" }>();

// Full class strings so Tailwind can find them.
// --page-bg: the page color, used to tint the glass header (NavHeader)
const backgrounds = {
	brown: "bg-brown text-cream [--page-bg:var(--color-brown)]",
	cream: "bg-cream text-brown [--page-bg:var(--color-cream)]",
	none: "bg-gray-50 text-gray-950 [--page-bg:var(--color-gray-50)]",
};

// Same color on <html>, so overscrolling (pulling past the top or bottom)
// shows it instead of the browser's white
const htmlBackgrounds = { brown: "bg-brown", cream: "bg-cream", none: "" };

useHead({
	htmlAttrs: {
		class: computed(() => htmlBackgrounds[props.background ?? "none"]),
	},
});
</script>

<template>
	<!-- Shell of every page, and of the error page (app.vue and error.vue) -->
	<div
		class="min-h-dvh pb-(--nav-height)"
		:class="backgrounds[props.background ?? 'none']"
	>
		<NuxtRouteAnnouncer />
		<!-- Page padding lives here; each page's root is a space-y-4 stack -->
		<main class="px-4 py-6">
			<slot />
		</main>
		<NavBottom />
	</div>
</template>
