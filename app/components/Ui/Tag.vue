<script setup lang="ts">
// Small pill label, e.g. the status on an activity card.
// info: neutral, dark: emphasis, interest: a like (pastel dot color),
// warning / error: state colors, brown tones: activity card tags.
// An icon before the text gets a 4 px gap
export type TagType =
	| "info"
	| "dark"
	| "interest"
	| "warning"
	| "error"
	| "brown"
	| "taupe"
	| "beige"
	| "faded";

withDefaults(defineProps<{ type?: TagType }>(), { type: "info" });

// Full class strings so Tailwind can find them
const styles: Record<TagType, string> = {
	info: "bg-sand text-ink",
	dark: "bg-ink text-cream",
	interest: "bg-dot text-ink",
	warning: "bg-orange-100 text-orange-700",
	error: "bg-red-100 text-red-700",
	brown: "bg-brown text-cream",
	taupe: "bg-muted text-cream",
	beige: "bg-beige text-ink",
	faded: "bg-line text-muted",
};
</script>

<template>
	<span
		class="inline-flex shrink-0 items-center gap-1 rounded-pill px-2 py-1 text-xs font-bold whitespace-nowrap"
		:class="styles[type]"
	>
		<slot />
	</span>
</template>
