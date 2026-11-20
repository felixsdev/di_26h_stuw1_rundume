<script setup lang="ts">
const items = [
	{ to: "/", label: "Discover" },
	{ to: "/categories", label: "Categories" },
	{ to: "/activities/new", label: "Create", primary: true },
	{ to: "/calendar", label: "Calendar" },
	{ to: "/community", label: "Community" },
];
</script>

<template>
	<!-- Fixed height (main.css), so full-screen pages can stop right above it -->
	<nav
		class="fixed inset-x-0 bottom-0 z-10 h-(--nav-height) border-t border-gray-200 bg-gray-50"
	>
		<ul class="grid h-full grid-cols-5 items-center">
			<li v-for="item in items" :key="item.to" class="h-full">
				<!-- Primary action: button in the middle -->
				<div
					v-if="item.primary"
					class="flex h-full items-center justify-center"
				>
					<!-- Icon only, so the label goes into aria-label for screen readers -->
					<UiButton :to="item.to" :aria-label="item.label">
						<Icon name="lucide:plus" class="size-4" />
					</UiButton>
				</div>
				<NuxtLink
					v-else
					:to="item.to"
					class="flex h-full items-center justify-center text-sm text-gray-500"
					exact-active-class="font-semibold text-gray-950"
				>
					{{ item.label }}
				</NuxtLink>
			</li>
		</ul>
	</nav>
</template>
