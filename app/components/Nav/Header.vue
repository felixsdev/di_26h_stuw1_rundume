<script setup lang="ts">
// Top of every page: back (or close ×, on forms) top left, filters, a title
// or nothing in between, slot buttons and the profile button on the right.
// title: the page title in the fixed row (main tabs: Categories, Calendar,
// Community); other pages put UiPageTitle below.
// back / close: where to go without in-app history (see NavBackButton).
// profile: false hides the profile button (e.g. /onboarding, where it would lead back).
// filters: the filter pills (FilterChips) in the row
// Default slot: more round white buttons on the right, before the profile
// button (e.g. share on activities)
withDefaults(
	defineProps<{
		back?: string;
		close?: string;
		profile?: boolean;
		filters?: boolean;
		title?: string;
	}>(),
	{ profile: true },
);

// Background only once the page is scrolled: at the top the header sits on
// the plain page. false on the server, so the first paint has none
const scrolled = ref(false);
const onScroll = () => (scrolled.value = window.scrollY > 0);
onMounted(() => {
	onScroll();
	window.addEventListener("scroll", onScroll, { passive: true });
});
onBeforeUnmount(() => window.removeEventListener("scroll", onScroll));
</script>

<template>
	<!-- Keeps the header's row free in the page flow (h-11 like the row), since
	     the header itself is fixed and the page scrolls underneath. With only
	     the profile button (no back, filters or title) the row takes no space (contents:
	     no box, so no gap either): the page's big title (UiPageTitle) starts
	     at the top, next to the button -->
	<div :class="back || close || filters || title ? 'h-11' : 'contents'">
		<!-- Taps go through the header (empty spots of the row) to the page
		     underneath. Only the buttons and filters in the row catch them -->
		<header
			class="pointer-events-none fixed inset-x-0 top-0 z-10 px-4 pt-6 pb-3"
		>
			<!-- Page color (--page-bg, set by the layout) with a thin line at the
			     bottom (current text color, so it fits the dark page too).
			     Fades in on scroll -->
			<div
				class="absolute inset-0 -z-10 border-b border-current/10 bg-(--page-bg) transition-opacity duration-300 ease-out motion-reduce:transition-none"
				:class="scrolled ? 'opacity-100' : 'opacity-0'"
				aria-hidden="true"
			/>
			<div class="flex h-11 items-center gap-4 *:pointer-events-auto">
				<NavBackButton v-if="back" :to="back" class="shrink-0" />
				<NavBackButton v-else-if="close" :to="close" close class="shrink-0" />
				<FilterChips v-if="filters" />
				<!-- Text color from the page (cream on the dark /categories) -->
				<h1
					v-if="title"
					class="min-w-0 truncate font-display text-title font-bold"
				>
					{{ title }}
				</h1>
				<div class="ml-auto flex shrink-0 gap-2">
					<slot />
					<NavProfileButton v-if="profile" />
				</div>
			</div>
		</header>
	</div>
</template>
