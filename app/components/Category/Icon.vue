<script setup lang="ts">
// A category icon in brown on its colored blob (categoryBlob.ts).
// Square; the size comes from the parent (class on the component)
const props = defineProps<{ slug: string; icon: string }>();

const blob = computed(() => categoryBlob(props.slug));
</script>

<template>
	<span class="relative block aspect-square text-brown" aria-hidden="true">
		<Icon
			:name="`dot:${blob.shape}`"
			class="absolute inset-0 size-full"
			:class="blob.color"
		/>
		<Icon :name="`category:${icon}`" class="relative size-full p-[8%]" />
	</span>
</template>
