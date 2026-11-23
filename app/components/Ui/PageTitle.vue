<script setup lang="ts">
// Big page title of the colored look, below the header row (which then only
// holds back and profile): display font title, optional subtitle, and an
// optional picture on the right (slot, e.g. a CategoryIcon).
// Colors follow the page's text color, so it works on brown and cream pages
defineProps<{ title: string; subtitle?: string }>();
</script>

<template>
	<div class="flex items-start gap-4">
		<div class="min-w-0 flex-1 space-y-1 pt-2">
			<h1 class="font-display text-4xl leading-tight font-bold wrap-break-word">
				{{ title }}
			</h1>
			<p v-if="subtitle" class="opacity-70">{{ subtitle }}</p>
		</div>
		<slot />
	</div>
</template>
