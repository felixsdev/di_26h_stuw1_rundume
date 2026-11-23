<script setup lang="ts">
// Top of every page: optional back button, optional icon, page title, profile button on the right.
// icon is a bare category icon name like in the database ("ski-gondel"), the prefix is added here.
// profile: false hides the profile button (e.g. /onboarding, where it would lead back).
// filters: the filter pills (FilterChips) in the row, in place of a title.
// glass: the glass is always on, not only once scrolled (Discover: no scroll,
// the map shows behind it)
const props = withDefaults(
	defineProps<{
		title?: string;
		back?: string;
		icon?: string;
		profile?: boolean;
		filters?: boolean;
		glass?: boolean;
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
const glassOn = computed(() => props.glass || scrolled.value);
</script>

<template>
	<!-- Keeps the header's row free in the page flow (h-10 like the row), since
	     the header itself is fixed and the page scrolls underneath. With only
	     the profile button (no back, no title) the row takes no space (contents:
	     no box, so no gap either): the page's big title (UiPageTitle) starts
	     at the top, next to the button -->
	<div :class="back || title || filters ? 'h-10' : 'contents'">
		<header class="fixed inset-x-0 top-0 z-10 px-4 pt-6 pb-12">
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
					:class="glassOn ? 'opacity-100' : 'opacity-0'"
				/>
				<div
					class="absolute inset-0 mask-b-from-30% mask-b-to-60% transition-[backdrop-filter] duration-500 ease-out motion-reduce:transition-none"
					:class="
						glassOn
							? 'backdrop-blur-xl backdrop-saturate-150'
							: 'backdrop-blur-[0px] backdrop-saturate-100'
					"
				/>
				<div
					class="absolute inset-0 mask-b-from-45% mask-b-to-80% transition-[backdrop-filter] duration-500 ease-out motion-reduce:transition-none"
					:class="glassOn ? 'backdrop-blur-md' : 'backdrop-blur-[0px]'"
				/>
				<div
					class="absolute inset-0 mask-b-from-60% mask-b-to-100% transition-[backdrop-filter] duration-500 ease-out motion-reduce:transition-none"
					:class="glassOn ? 'backdrop-blur-xs' : 'backdrop-blur-[0px]'"
				/>
			</div>
			<div class="flex h-10 items-center gap-4">
				<NavBackButton v-if="back" :to="back" class="shrink-0" />
				<!-- Long titles stay on one line and end in "…"; the full text shows on hover -->
				<h1
					v-if="title"
					:title="title"
					class="flex min-w-0 items-center gap-2 text-2xl font-semibold"
				>
					<Icon
						v-if="icon"
						:name="`category:${icon}`"
						class="size-6 shrink-0"
					/>
					<span class="truncate">{{ title }}</span>
				</h1>
				<FilterChips v-if="filters" />
				<NavProfileButton v-if="profile" class="ml-auto shrink-0" />
			</div>
		</header>
	</div>
</template>
