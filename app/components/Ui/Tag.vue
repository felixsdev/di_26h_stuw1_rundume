<script setup lang="ts">
// Small pill label, e.g. the status on an activity card.
// info: neutral, dark: emphasis, interest: a like (pastel dot color),
// warning / error: state colors
type Type = "info" | "dark" | "interest" | "warning" | "error";

withDefaults(defineProps<{ type?: Type }>(), { type: "info" });

// Full class strings so Tailwind can find them
const styles: Record<Type, string> = {
	info: "bg-sand text-ink",
	dark: "bg-brown text-cream",
	interest: "bg-dot text-ink",
	warning: "bg-orange-100 text-orange-700",
	error: "bg-red-100 text-red-700",
};
</script>

<template>
	<span
		class="inline-block shrink-0 rounded-full px-2 py-1 text-xs font-bold whitespace-nowrap"
		:class="styles[type]"
	>
		<slot />
	</span>
</template>
