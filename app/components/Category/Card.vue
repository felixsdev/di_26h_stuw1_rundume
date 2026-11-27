<script setup lang="ts">
// White card with the category icon on its colored blob, a title and the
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
		class="block hover-grow-card space-y-2 rounded-card bg-paper p-4 motion-safe:animate-fade-in"
	>
		<CategoryIcon :slug="slug" :icon="icon" />
		<h2 class="font-display text-section font-bold wrap-break-word text-ink">
			{{ name }}
		</h2>
		<p class="text-sm font-medium text-muted">
			{{ upcoming }} {{ upcoming === 1 ? "event" : "events" }}
		</p>
	</NuxtLink>
</template>
