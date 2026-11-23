<script setup lang="ts">
// Round avatar with the first letter of a username (profiles have no photos
// yet). The color is one of the blob colors, always the same per name.
// Size via class, the letter scales with it (text size from the parent)
const props = defineProps<{ name: string }>();

// Full class strings so Tailwind can find them
const COLORS = [
	"bg-coral",
	"bg-lavender",
	"bg-lilac",
	"bg-mint",
	"bg-peach",
	"bg-pink",
	"bg-sage",
	"bg-sky-blue",
	"bg-vanilla",
];

const color = computed(() => {
	let hash = 0;
	for (const char of props.name) hash = (hash * 31 + char.codePointAt(0)!) | 0;
	return COLORS[Math.abs(hash) % COLORS.length];
});

// Array.from: one whole character, also outside the BMP
const letter = computed(() => Array.from(props.name)[0]?.toUpperCase() ?? "?");
</script>

<template>
	<span
		class="inline-grid shrink-0 place-items-center rounded-full font-bold text-brown"
		:class="color"
		aria-hidden="true"
	>
		{{ letter }}
	</span>
</template>
