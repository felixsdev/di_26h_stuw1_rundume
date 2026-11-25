<script setup lang="ts">
// Tab bar: a white bar along the bottom edge with four tabs and the Create
// button (a round ink +, icon only) in the middle. The active tab is ink and
// bold, the others muted
const tabs = [
	{ to: "/", label: "Discover", icon: "lucide:compass" },
	{ to: "/categories", label: "Categories", icon: "lucide:layout-grid" },
	{ to: "/activities/new", label: "Create", icon: "lucide:plus", create: true },
	{ to: "/calendar", label: "Calendar", icon: "lucide:calendar" },
	{ to: "/community", label: "Community", icon: "lucide:users" },
];
</script>

<template>
	<!-- Takes --nav-height (main.css) at the bottom, so full-screen pages can stop
	     right above it -->
	<nav
		class="fixed inset-x-0 bottom-0 z-10 h-(--nav-height) border-t border-line bg-white"
	>
		<ul class="grid h-full grid-cols-5">
			<li v-for="tab in tabs" :key="tab.to">
				<!-- Create: icon only, the label goes into aria-label for screen readers -->
				<NuxtLink
					v-if="tab.create"
					:to="tab.to"
					:aria-label="tab.label"
					class="group flex h-full items-center justify-center focus-visible:outline-none"
				>
					<span
						class="grid size-14 place-items-center rounded-full bg-ink text-cream transition-transform duration-300 ease-out group-hover:scale-105 group-active:scale-105 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-ink motion-reduce:transition-none"
					>
						<Icon :name="tab.icon" class="size-7" />
					</span>
				</NuxtLink>
				<NuxtLink
					v-else
					:to="tab.to"
					class="group flex h-full flex-col items-center justify-center gap-1 text-xs text-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
					exact-active-class="font-bold text-ink"
				>
					<Icon
						:name="tab.icon"
						class="size-6 transition-transform duration-300 ease-out group-hover:scale-110 motion-reduce:transition-none"
					/>
					<span class="leading-none">{{ tab.label }}</span>
				</NuxtLink>
			</li>
		</ul>
	</nav>
</template>
