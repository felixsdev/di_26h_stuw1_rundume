<script setup lang="ts">
// White card with a black left edge: activities are content, set apart from category tiles
defineProps<{ name: string; slug: string }>();
</script>

<template>
	<NuxtLink
		:to="`/activities/${slug}`"
		class="block border border-l-4 border-gray-200 border-l-gray-950 bg-gray-50 p-4 text-base hover-lift"
	>
		{{ name }}
	</NuxtLink>
</template>
