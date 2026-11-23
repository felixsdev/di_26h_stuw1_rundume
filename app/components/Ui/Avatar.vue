<script setup lang="ts">
// Round avatar with the first letter of a username (profiles have no photos
// yet): brown letter on sand. Size via class, the letter scales with it (text
// size from the parent)
const props = defineProps<{ name: string }>();

// Array.from: one whole character, also outside the BMP
const letter = computed(() => Array.from(props.name)[0]?.toUpperCase() ?? "?");
</script>

<template>
	<span
		class="inline-grid shrink-0 place-items-center rounded-full bg-sand font-bold text-brown"
		aria-hidden="true"
	>
		{{ letter }}
	</span>
</template>
