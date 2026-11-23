<script setup lang="ts">
// Round avatar with the first letter of a username (profiles have no photos
// yet). The color is one of the blob colors, always the same per name
// (utils/avatar.ts). Size via class, the letter scales with it (text size
// from the parent)
const props = defineProps<{ name: string }>();

const color = computed(() => avatarColor(props.name));
const letter = computed(() => avatarLetter(props.name));
</script>

<template>
	<span
		class="inline-grid shrink-0 place-items-center rounded-full font-bold text-ink"
		:class="color"
		aria-hidden="true"
	>
		{{ letter }}
	</span>
</template>
