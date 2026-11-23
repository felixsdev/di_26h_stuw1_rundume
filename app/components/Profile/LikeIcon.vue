<script setup lang="ts">
// A like's icon (app/assets/icons/activities/) in ink on its colored blob
// (likeBlob.ts), like CategoryIcon. Square; the size comes from the parent
const props = defineProps<{ icon: string }>();

const blob = computed(() => likeBlob(props.icon));
</script>

<template>
	<span class="relative block aspect-square text-ink" aria-hidden="true">
		<Icon
			:name="`dot:${blob.shape}`"
			class="absolute inset-0 size-full"
			:class="blob.color"
		/>
		<Icon :name="`activity:${icon}`" class="relative size-full p-[12%]" />
	</span>
</template>
