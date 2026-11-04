<script setup lang="ts">
const items = [
	{ to: '/', label: 'Discover' },
	{ to: '/categories', label: 'Categories' },
	{ to: '/calendar', label: 'Calendar' },
	{ to: '/community', label: 'Community' },
]
</script>

<template>
	<nav class="fixed inset-x-0 bottom-0 border-t border-sand-200 bg-sand-50 pb-[env(safe-area-inset-bottom)]">
		<ul class="grid grid-cols-4">
			<li v-for="item in items" :key="item.to">
				<NuxtLink
					:to="item.to"
					class="block py-4 text-center text-sm text-sand-500"
					exact-active-class="font-semibold text-brand-800"
				>
					{{ item.label }}
				</NuxtLink>
			</li>
		</ul>
	</nav>
</template>
