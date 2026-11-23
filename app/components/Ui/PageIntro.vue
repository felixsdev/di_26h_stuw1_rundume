<script setup lang="ts">
// Intro below the header in the colored look (the title itself sits in the
// header): optional subtitle and an optional picture on the right (slot, e.g.
// a CategoryIcon). Colors follow the page's text color, so it works on brown
// and cream pages
defineProps<{ subtitle?: string }>();
</script>

<template>
	<div class="flex items-start gap-4">
		<p v-if="subtitle" class="min-w-0 flex-1 opacity-70">{{ subtitle }}</p>
		<slot />
	</div>
</template>
