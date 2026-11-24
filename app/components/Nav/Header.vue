<script setup lang="ts">
// Top of every page: back (or close ×, on forms) top left, filters or nothing
// in between, slot buttons and the profile button on the right. The page title is UiPageTitle below.
// back / close: where to go without in-app history (see NavBackButton).
// profile: false hides the profile button (e.g. /onboarding, where it would lead back).
// filters: the filter pills (FilterChips) in the row
// Default slot: more round glass buttons on the right, before the profile
// button (e.g. share, or the settings gear on the own profile)
withDefaults(
	defineProps<{
		back?: string;
		close?: string;
		profile?: boolean;
		filters?: boolean;
	}>(),
	{ profile: true },
);

// Glass only once the page is scrolled: at the top the header sits on the
// plain page. false on the server, so the first paint has no glass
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
	     the profile button (no back, no filters) the row takes no space (contents:
	     no box, so no gap either): the page's big title (UiPageTitle) starts
	     at the top, next to the button -->
	<div :class="back || close || filters ? 'h-11' : 'contents'">
		<!-- Taps go through the header (empty spots of the row and the blur
		     below it) to the page underneath, e.g. the profile hero's gear.
		     Only the buttons and filters in the row catch them -->
		<header
			class="pointer-events-none fixed inset-x-0 top-0 z-10 px-4 pt-6 pb-12"
		>
			<!-- Glass behind the row, fading out towards the bottom: a tint in the
			     page color (--page-bg, set by the layout) and three blur layers,
			     strong to light, each fading out a bit further down, so the blur
			     eases to zero instead of ending in one edge.
			     Eases in on scroll: the tint fades, the blur grows from 0px. Not via
			     opacity on this wrapper, which would cut off the blur until it's at 1
			     (it snapped in). blur-[0px] / saturate-100 keep the same filter list,
			     so the browser can animate between the two -->
			<div class="absolute inset-0 -z-10" aria-hidden="true">
				<div
					class="absolute inset-0 bg-linear-to-b from-(--page-bg)/60 from-40% to-transparent transition-opacity duration-500 ease-out motion-reduce:transition-none"
					:class="scrolled ? 'opacity-100' : 'opacity-0'"
				/>
				<div
					class="absolute inset-0 mask-b-from-30% mask-b-to-60% transition-[backdrop-filter] duration-500 ease-out motion-reduce:transition-none"
					:class="
						scrolled
							? 'backdrop-blur-xl backdrop-saturate-150'
							: 'backdrop-blur-[0px] backdrop-saturate-100'
					"
				/>
				<div
					class="absolute inset-0 mask-b-from-45% mask-b-to-80% transition-[backdrop-filter] duration-500 ease-out motion-reduce:transition-none"
					:class="scrolled ? 'backdrop-blur-md' : 'backdrop-blur-[0px]'"
				/>
				<div
					class="absolute inset-0 mask-b-from-60% mask-b-to-100% transition-[backdrop-filter] duration-500 ease-out motion-reduce:transition-none"
					:class="scrolled ? 'backdrop-blur-xs' : 'backdrop-blur-[0px]'"
				/>
			</div>
			<div class="flex h-11 items-center gap-4 *:pointer-events-auto">
				<NavBackButton v-if="back" :to="back" class="shrink-0" />
				<NavBackButton v-else-if="close" :to="close" close class="shrink-0" />
				<FilterChips v-if="filters" />
				<div class="ml-auto flex shrink-0 gap-2">
					<slot />
					<NavProfileButton v-if="profile" />
				</div>
			</div>
		</header>
	</div>
</template>
