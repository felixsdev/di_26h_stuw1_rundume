<script setup lang="ts">
// iOS-style tab bar: a floating glass pill with the tabs, and the Create
// button as a separate glass circle next to it
const tabs = [
	{ to: "/", label: "Discover", icon: "lucide:compass" },
	{ to: "/categories", label: "Categories", icon: "lucide:layout-grid" },
	{ to: "/calendar", label: "Calendar", icon: "lucide:calendar" },
	{ to: "/community", label: "Community", icon: "lucide:users" },
];

// One capsule slides to the active tab. On pages without a tab it fades out
// where it was, so the next tab slides in from there
const route = useRoute();
const active = computed(() => tabs.findIndex((tab) => tab.to === route.path));
const last = ref(Math.max(active.value, 0));
watch(active, (index) => {
	if (index >= 0) last.value = index;
});
</script>

<template>
	<!-- Takes --nav-height (main.css) at the bottom, so full-screen pages can stop
	     right above it. pointer-events-none: the gaps around the bar let taps through -->
	<nav
		class="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex h-(--nav-height) items-center gap-3 px-4 pt-2 pb-4"
	>
		<div
			class="pointer-events-auto relative h-full flex-1 rounded-full glass p-1"
		>
			<!-- Active capsule: a quarter of the bar (minus the p-1 padding), moved
			     one tab width (100% of itself) per step -->
			<span
				class="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/4)] rounded-full bg-gray-950/10 transition-[translate,opacity] duration-300 ease-out motion-reduce:transition-none"
				:class="active < 0 && 'opacity-0'"
				:style="{ translate: `${last * 100}% 0` }"
				aria-hidden="true"
			/>
			<ul class="relative grid h-full grid-cols-4">
				<li v-for="tab in tabs" :key="tab.to">
					<NuxtLink
						:to="tab.to"
						class="flex h-full flex-col items-center justify-center gap-0.5 rounded-full text-xs text-gray-950 focus-visible:outline-2 focus-visible:outline-gray-950"
						exact-active-class="font-semibold"
					>
						<Icon :name="tab.icon" class="size-5" />
						<span>{{ tab.label }}</span>
					</NuxtLink>
				</li>
			</ul>
		</div>
		<!-- Icon only, so the label goes into aria-label for screen readers -->
		<NuxtLink
			to="/activities/new"
			aria-label="Create"
			class="pointer-events-auto flex aspect-square h-full items-center justify-center rounded-full glass text-gray-950 focus-visible:outline-2 focus-visible:outline-gray-950"
			exact-active-class="bg-gray-950! text-gray-50!"
		>
			<Icon name="lucide:plus" class="size-6" />
		</NuxtLink>
	</nav>
</template>
