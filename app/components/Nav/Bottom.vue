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
	<nav
		class="fixed inset-x-0 bottom-0 border-t border-gray-200 bg-gray-50 pb-[env(safe-area-inset-bottom)]"
	>
		<ul class="grid grid-cols-5 items-center">
			<li v-for="item in items" :key="item.to">
				<!-- Primary action: button in the middle -->
				<div v-if="item.primary" class="flex justify-center">
					<ButtonApp :to="item.to" color="gray">
						<Icon name="lucide:plus" class="size-4" />
					</ButtonApp>
				</div>
				<NuxtLink
					v-else
					:to="item.to"
					class="block py-4 text-center text-sm text-gray-500"
					exact-active-class="font-semibold text-gray-950"
				>
					{{ item.label }}
				</NuxtLink>
			</li>
		</ul>
	</nav>
</template>
