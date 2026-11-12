<script setup lang="ts">
// Small label next to something, e.g. the status on an activity card.
// Colors follow the states in the styleguide: gray neutral, dark for emphasis,
// orange needs attention (warning), red didn't work out (error)
type Type = "info" | "dark" | "warning" | "error";

withDefaults(defineProps<{ type?: Type }>(), { type: "info" });

// Full class strings so Tailwind can find them
const styles: Record<Type, string> = {
	info: "border-gray-200 bg-gray-100 text-gray-950",
	dark: "border-gray-950 bg-gray-950 text-gray-50",
	warning: "border-orange-700 bg-orange-100 text-orange-700",
	error: "border-red-700 bg-red-100 text-red-700",
};
</script>

<template>
	<span
		class="inline-block shrink-0 border px-2 py-0.5 text-sm whitespace-nowrap"
		:class="styles[type]"
	>
		<slot />
	</span>
</template>
