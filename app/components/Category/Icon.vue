<script setup lang="ts">
// A category icon in brown on its pastel blob (shape from categoryBlob.ts).
// Square; the size comes from the parent (class on the component)
const props = defineProps<{ slug: string; icon: string }>();

const shape = computed(() => categoryBlob(props.slug));
</script>

<template>
	<span class="relative block aspect-square text-brown" aria-hidden="true">
		<Icon :name="`dot:${shape}`" class="absolute inset-0 size-full text-dot" />
		<Icon :name="`category:${icon}`" class="relative size-full p-[8%]" />
	</span>
</template>
