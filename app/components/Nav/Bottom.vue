<script setup lang="ts">
// Tab bar: a paper bar along the bottom edge with four tabs and the Create
// button (a cream + on an ink blob, icon only) in the middle. Hand-drawn icons
// (app/assets/icons/nav/). The active tab is ink and bold, its icon on a
// pastel blob (like CategoryIcon), the others muted.
// Full class names, so Tailwind finds them
const tabs = [
	{
		to: "/",
		label: "Discover",
		icon: "nav:discover",
		blob: "dot:sky-blue",
		color: "text-mint",
	},
	{
		to: "/categories",
		label: "Categories",
		icon: "nav:categories",
		blob: "dot:peach-2",
		color: "text-peach",
	},
	{
		to: "/activities/new",
		label: "Create",
		icon: "nav:create",
		blob: "dot:coral",
		create: true,
	},
	{
		to: "/calendar",
		label: "Calendar",
		icon: "nav:calendar",
		blob: "dot:vanilla-2",
		color: "text-vanilla",
	},
	{
		to: "/chats",
		label: "Chats",
		icon: "nav:chats",
		blob: "dot:lavender",
		color: "text-lavender",
	},
];

const route = useRoute();
</script>

<template>
	<!-- Takes --nav-height (main.css) at the bottom, so full-screen pages can stop
	     right above it -->
	<nav
		class="fixed inset-x-0 bottom-0 z-10 h-(--nav-height) bg-paper"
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
						class="relative grid size-14 place-items-center rounded-full text-cream transition-transform duration-300 ease-out group-hover:scale-105 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-ink group-active:scale-105 motion-reduce:transition-none"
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
					class="group flex h-full flex-col items-center justify-center text-xs text-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
					exact-active-class="font-bold text-ink"
				>
					<span class="relative grid size-10 place-items-center">
						<!-- The blob pops in behind the active tab's icon -->
						<Icon
							:name="tab.blob"
							class="absolute inset-0 size-full transition-transform duration-300 ease-out motion-reduce:transition-none"
							:class="[
								tab.color,
								tab.to === route.path ? 'scale-100' : 'scale-0',
							]"
						/>
						<Icon
							:name="tab.icon"
							class="relative size-6 transition-transform duration-300 ease-out group-hover:scale-110 motion-reduce:transition-none"
						/>
					</span>
					<!-- -mt-1: the blob box leaves 8px below the icon, pull the label closer -->
					<span class="-mt-1 leading-none">{{ tab.label }}</span>
				</NuxtLink>
			</li>
		</ul>
	</nav>
</template>
