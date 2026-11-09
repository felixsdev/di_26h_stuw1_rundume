<script setup lang="ts">
// Grey tile with a bold label: categories are navigation, not content
defineProps<{ name: string; slug: string; icon: string | null }>();
</script>

<template>
	<NuxtLink
		:to="`/categories/${slug}`"
		class="flex items-center justify-start gap-2 border border-gray-200 p-4 text-base font-semibold transition-shadow duration-300 hover:shadow-lg"
	>
		<Icon :name="`lucide:${icon}`" class="size-6" />
		<span>{{ name }}</span>
	</NuxtLink>
</template>
