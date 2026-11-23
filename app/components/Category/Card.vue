<script setup lang="ts">
// Cream card with the category icon on a colored blob, a bold title and the
// number of upcoming activities. Categories are navigation, not content.
// Tilt and offset come from the page (class on the component)
defineProps<{
	name: string;
	slug: string;
	icon: string;
	upcoming: number;
}>();
</script>

<template>
	<NuxtLink
		:to="`/categories/${slug}`"
		class="block space-y-2 rounded-card bg-cream p-4 text-brown hover-lift"
	>
		<CategoryIcon :slug="slug" :icon="icon" />
		<h2 class="font-display text-xl leading-tight font-bold wrap-break-word">
			{{ name }}
		</h2>
		<p class="text-sm font-semibold text-gray-500">
			{{ upcoming }} {{ upcoming === 1 ? "event" : "events" }}
		</p>
	</NuxtLink>
</template>
