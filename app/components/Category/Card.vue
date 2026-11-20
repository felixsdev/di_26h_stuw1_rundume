<script setup lang="ts">
// Grey tile with a bold label: categories are navigation, not content
defineProps<{ name: string; slug: string; icon: string }>();
</script>

<template>
	<NuxtLink
		:to="`/categories/${slug}`"
		class="flex items-center gap-2 border border-gray-200 bg-gray-100 p-4 text-base font-semibold hover-lift"
	>
		<Icon :name="`category:${icon}`" class="size-6" />
		<span>{{ name }}</span>
	</NuxtLink>
</template>
