<script setup lang="ts">
// Tab bar: a paper bar along the bottom edge with four tabs and the Create
// button (a cream + on an ink blob, icon only) in the middle. Hand-drawn icons
// (app/assets/icons/nav/). The active tab is ink and bold, its icon on a
// pastel blob (like CategoryIcon), the others muted. A tab also stays active
// on its own sub-pages (section: the category pages under Categories).
// Desktop (lg): the same tabs stacked in a rail along the left edge
// (--side-width, set by the layout), the bottom bar is gone. Create moves
// below the last tab there.
// Full class names, so Tailwind finds them
const tabs = [
	{
		to: "/",
		label: "nav.discover",
		icon: "nav:discover",
		blob: "dot:nav-discover",
		color: "text-mint",
	},
	{
		to: "/categories",
		section: "/categories/",
		label: "nav.categories",
		icon: "nav:categories",
		blob: "dot:nav-categories",
		color: "text-peach",
	},
	{
		to: "/activities/new",
		label: "nav.create",
		icon: "nav:create",
		blob: "dot:nav-create",
		create: true,
	},
	{
		to: "/calendar",
		label: "nav.calendar",
		icon: "nav:calendar",
		blob: "dot:nav-calendar",
		color: "text-vanilla",
	},
	{
		to: "/chats",
		label: "nav.chats",
		icon: "nav:chats",
		blob: "dot:nav-chats",
		color: "text-lavender",
	},
];

const route = useRoute();
const isActive = (tab: { to: string; section?: string }) =>
	route.path === tab.to ||
	(!!tab.section && route.path.startsWith(tab.section));

// Tapping the tab you're on scrolls it back to the top (like native apps).
// Smooth, unless reduced motion is on
const scrollToTop = (tab: { to: string }) => {
	if (route.path !== tab.to) return;
	const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
	window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
};
</script>

<template>
	<!-- Takes --nav-height (main.css) at the bottom, so full-screen pages can stop
	     right above it. Desktop: --nav-height is 0, the rail takes
	     --side-width on the left -->
	<nav
		class="fixed inset-x-0 bottom-0 z-10 h-(--nav-height) bg-paper shadow-bar lg:top-0 lg:right-auto lg:h-auto lg:w-(--side-width) lg:shadow-none"
	>
		<ul class="grid h-full grid-cols-5 lg:flex lg:flex-col lg:gap-2 lg:py-6">
			<li
				v-for="tab in tabs"
				:key="tab.to"
				class="lg:h-20"
				:class="{ 'lg:order-last': tab.create }"
			>
				<!-- Create: icon only, the label goes into aria-label for screen readers -->
				<NuxtLink
					v-if="tab.create"
					:to="tab.to"
					:aria-label="$t(tab.label)"
					class="group flex h-full items-center justify-center focus-visible:outline-none"
				>
					<span
						class="relative grid size-14 child-grow place-items-center rounded-pill text-cream group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-ink group-active:scale-95 group-active:duration-100"
					>
						<Icon
							:name="tab.blob"
							class="absolute inset-0 size-full text-ink"
						/>
						<Icon :name="tab.icon" class="relative size-7" />
					</span>
				</NuxtLink>
				<NuxtLink
					v-else
					:to="tab.to"
					class="group flex h-full flex-col items-center justify-center text-xs focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
					:class="isActive(tab) ? 'font-bold text-ink' : 'text-muted'"
					@click="scrollToTop(tab)"
				>
					<span
						class="relative grid size-10 child-grow place-items-center group-active:scale-95 group-active:duration-100"
					>
						<!-- The blob pops in behind the active tab's icon -->
						<Icon
							:name="tab.blob"
							class="absolute inset-0 size-full transition-transform duration-300 ease-out motion-reduce:transition-none"
							:class="[tab.color, isActive(tab) ? 'scale-100' : 'scale-0']"
						/>
						<Icon :name="tab.icon" class="relative size-6" />
					</span>
					<!-- -mt-1: the blob box leaves 8px below the icon, pull the label closer -->
					<span class="-mt-1 leading-none">{{ $t(tab.label) }}</span>
				</NuxtLink>
			</li>
		</ul>
	</nav>
</template>
