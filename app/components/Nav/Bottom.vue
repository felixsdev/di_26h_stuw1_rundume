<script setup lang="ts">
// iOS-style tab bar: a floating glass pill with the tabs and the Create
// button (icon only) in the middle.
// Lucide has no filled icons, so `filled` fills the outline shapes of the
// active tab's icon with CSS (rendered as inline SVG for that); inner details
// that would vanish are drawn in cream instead. Create is always filled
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
		to: "/activities/new",
		label: "Create",
		icon: "lucide:circle-plus",
		filled: "[&_circle]:fill-current [&_path]:stroke-cream",
		iconOnly: true,
		alwaysFilled: true,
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

// How far the capsule reaches past its tab. On phones a tab is barely wider
// than its label, so the capsule always overlaps the tabs next to it (like
// iOS liquid glass) to give the text room. Wider screens only reach on hover
const reach = { left: "max-sm:left-[-14%]", right: "max-sm:right-[-14%]" };
const reachHover = {
	left: "left-[-2.5%] max-sm:left-[-14%]",
	right: "right-[-2.5%] max-sm:right-[-14%]",
};
</script>

<template>
	<!-- Takes --nav-height (main.css) at the bottom, so full-screen pages can stop
	     right above it. pointer-events-none: the gaps around the bar let taps through -->
	<nav
		class="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex h-(--nav-height) items-center px-4 pt-2 pb-4"
	>
		<!-- Pressing a tab swells the whole bar a little, like iOS -->
		<div
			class="pointer-events-auto relative h-full w-full rounded-full glass p-1 shadow-lg transition-transform duration-300 ease-out has-active:scale-105 motion-reduce:transition-none"
			@pointerleave="hovered = null"
		>
			<!-- Capsule: a fifth of the bar (minus the p-1 padding), moved one tab
			     width (100% of itself) per step. On hover the inner pill widens
			     (insets, not scale-x, so its rounded ends keep their shape), but
			     never past the bar's padding on the outer tabs, so it stays
			     concentric with the bar's corners like the active one -->
			<span
				class="nav-capsule absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/5)] transition-[translate,opacity] duration-300 ease-out motion-reduce:transition-none"
				:class="shown < 0 && 'opacity-0'"
				:style="{ translate: `${last * 100}% 0` }"
				aria-hidden="true"
			>
				<span
					class="absolute inset-0 rounded-full bg-ink/15 transition-[left,right] duration-300 ease-out motion-reduce:transition-none"
					:class="[
						last > 0 && (hovered !== null ? reachHover.left : reach.left),
						last < tabs.length - 1 &&
							(hovered !== null ? reachHover.right : reach.right),
					]"
				/>
			</span>
			<ul class="relative grid h-full grid-cols-5">
				<li v-for="(tab, index) in tabs" :key="tab.to">
					<!-- Icon only: the label goes into aria-label for screen readers -->
					<NuxtLink
						:to="tab.to"
						:aria-label="tab.iconOnly ? tab.label : undefined"
						class="flex h-full flex-col items-center justify-center gap-1 rounded-full text-xs text-ink focus-visible:outline-2 focus-visible:outline-ink"
						exact-active-class="font-bold"
						@pointerenter="onEnter($event, index)"
					>
						<Icon
							:name="tab.icon"
							mode="svg"
							:class="[
								tab.iconOnly ? 'size-7' : 'size-5',
								(index === active || tab.alwaysFilled) && tab.filled,
							]"
						/>
						<span v-if="!tab.iconOnly">{{ tab.label }}</span>
					</NuxtLink>
				</li>
			</ul>
		</div>
	</nav>
</template>
