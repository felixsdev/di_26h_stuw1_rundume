<script setup lang="ts">
// Top of every page: back (or close ×, on forms) top left, filters, a title
// or nothing in between, slot buttons and the profile button on the right.
// title: the page title in the fixed row (main tabs: Categories, Calendar,
// Chats); other pages put UiPageTitle below.
// back / close: where to go without in-app history (see NavBackButton).
// profile: false hides the profile button (e.g. /onboarding, where it would lead back).
// filters: the filter pills (FilterChips) in the row
// transparent: no background or line at first, the content shows through (the
// map, photo heroes). The background comes back once a hero has scrolled away
// title slot: replaces the title (the chat's activity)
// Default slot: more round white buttons on the right, before the profile
// button (e.g. share on activities)
const props = withDefaults(
	defineProps<{
		back?: string;
		close?: string;
		profile?: boolean;
		filters?: boolean;
		title?: string;
		transparent?: boolean;
	}>(),
	{ profile: true },
);

// Line under the header only once the page is scrolled. false on the
// server, so the first paint has none
const scrolled = ref(false);
// transparent: scrolled past the hero (min-h-80, 320 px, minus the header's
// ~80 px), so the page color comes back before text runs under the buttons
const pastHero = ref(false);
const onScroll = () => {
	scrolled.value = window.scrollY > 0;
	pastHero.value = window.scrollY > 240;
};
const solid = computed(() => !props.transparent || pastHero.value);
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
	<div
		:class="
			back || close || filters || title || $slots.title ? 'h-11' : 'contents'
		"
	>
		<!-- Taps go through the header (empty spots of the row) to the page
		     underneath. Only the buttons and filters in the row catch them -->
		<header
			class="pointer-events-none fixed inset-x-0 top-0 z-10 px-4 pt-6 pb-3"
		>
			<!-- The page color (--page-bg, set by the layout); when transparent
			     it fades in only past the hero. The thin line at the bottom
			     (current text color, so it fits the dark page too) fades in on
			     scroll -->
			<div
				class="absolute inset-0 -z-10 border-b transition-colors duration-300 ease-out motion-reduce:transition-none"
				:class="[
					solid ? 'bg-(--page-bg)' : 'bg-transparent',
					solid && scrolled ? 'border-current/10' : 'border-transparent',
				]"
				aria-hidden="true"
			/>
			<!-- Over the content (no background): a drop shadow lifts the
			     buttons and pills off it. drop-shadow (a filter) follows their
			     round shapes; the filter popovers live in the top layer, so it
			     doesn't touch them -->
			<div
				class="flex h-11 items-center gap-4 transition-[filter] duration-300 ease-out *:pointer-events-auto motion-reduce:transition-none"
				:class="!solid && 'drop-shadow-md'"
			>
				<NavBackButton v-if="back" :to="back" class="shrink-0" />
				<NavBackButton v-else-if="close" :to="close" close class="shrink-0" />
				<FilterChips v-if="filters" />
				<!-- Text color from the page (cream on the dark /categories) -->
				<!-- title slot: own content instead of the big title (the chat:
				     cover, name and a line below) -->
				<div v-if="$slots.title" class="min-w-0 flex-1">
					<slot name="title" />
				</div>
				<h1
					v-else-if="title"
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
