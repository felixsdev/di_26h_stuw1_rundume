<script setup lang="ts">
// iOS-style tab bar: a floating glass pill with the tabs, and the Create
// button as a separate glass circle next to it.
// Lucide has no filled icons, so `filled` fills the outline shapes of the
// active tab's icon with CSS (rendered as inline SVG for that); inner details
// that would vanish are drawn in cream instead
const tabs = [
	{
		to: "/",
		label: "Discover",
		icon: "lucide:compass",
		filled: "[&_circle]:fill-current [&_path]:stroke-cream",
	},
	{
		to: "/categories",
		label: "Categories",
		icon: "lucide:layout-grid",
		filled: "[&_rect]:fill-current",
	},
	{
		to: "/calendar",
		label: "Calendar",
		icon: "lucide:calendar",
		filled: "[&_rect]:fill-current [&_path:last-child]:stroke-cream",
	},
	{
		to: "/community",
		label: "Community",
		icon: "lucide:users",
		filled: "[&_circle]:fill-current [&_path]:fill-current",
	},
];

// One capsule slides to the active tab, and with a mouse to the hovered tab
// (back to the active one on leave). On pages without a tab it fades out
// where it was, so the next tab slides in from there
const route = useRoute();
const active = computed(() => tabs.findIndex((tab) => tab.to === route.path));
const hovered = ref<number | null>(null);
const shown = computed(() => hovered.value ?? active.value);
const last = ref(Math.max(active.value, 0));
watch(shown, (index) => {
	if (index >= 0) last.value = index;
});

// Mouse only: on touch, pointerenter also fires on a tap and would leave the
// capsule on the tapped tab before the page has changed
const onEnter = (event: PointerEvent, index: number) => {
	if (event.pointerType === "mouse") hovered.value = index;
};
</script>

<template>
	<!-- Takes --nav-height (main.css) at the bottom, so full-screen pages can stop
	     right above it. pointer-events-none: the gaps around the bar let taps through -->
	<nav
		class="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex h-(--nav-height) items-center gap-3 px-4 pt-2 pb-4"
	>
		<!-- Pressing a tab swells the whole bar a little, like iOS -->
		<div
			class="pointer-events-auto relative h-full flex-1 rounded-full glass p-1 transition-transform duration-300 ease-out has-active:scale-105 motion-reduce:transition-none"
			@pointerleave="hovered = null"
		>
			<!-- Capsule: a quarter of the bar (minus the p-1 padding), moved one tab
			     width (100% of itself) per step. Pressing a tab makes it swell too -->
			<span
				class="nav-capsule absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/4)] rounded-full bg-brown/15 transition-[translate,scale,opacity] duration-300 ease-out motion-reduce:transition-none"
				:class="[shown < 0 && 'opacity-0', hovered !== null && 'scale-x-105']"
				:style="{ translate: `${last * 100}% 0` }"
				aria-hidden="true"
			/>
			<ul class="relative grid h-full grid-cols-4">
				<li v-for="(tab, index) in tabs" :key="tab.to">
					<NuxtLink
						:to="tab.to"
						class="flex h-full flex-col items-center justify-center gap-0.5 rounded-full text-xs text-brown focus-visible:outline-2 focus-visible:outline-gray-950"
						exact-active-class="font-bold"
						@pointerenter="onEnter($event, index)"
					>
						<Icon
							:name="tab.icon"
							mode="svg"
							class="size-5"
							:class="index === active && tab.filled"
						/>
						<span>{{ tab.label }}</span>
					</NuxtLink>
				</li>
			</ul>
		</div>
		<!-- Icon only, so the label goes into aria-label for screen readers -->
		<NuxtLink
			to="/activities/new"
			aria-label="Create"
			class="pointer-events-auto flex aspect-square h-full items-center justify-center rounded-full glass text-brown transition-[scale,background-color] duration-300 ease-out hover:bg-gray-50/70 focus-visible:outline-2 focus-visible:outline-gray-950 active:scale-110 motion-reduce:transition-none"
			exact-active-class="bg-brown! text-cream!"
		>
			<Icon name="lucide:plus" class="size-6" />
		</NuxtLink>
	</nav>
</template>
