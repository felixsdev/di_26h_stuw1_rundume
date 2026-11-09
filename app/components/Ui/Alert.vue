<script setup lang="ts">
// Message box for the four states: info, success, warning, error
type Type = "info" | "success" | "warning" | "error";

withDefaults(defineProps<{ type?: Type }>(), { type: "info" });

// Full class strings so Tailwind can find them
const styles: Record<Type, string> = {
	info: "border-gray-200 bg-gray-100 text-gray-950",
	success: "border-green-700 bg-green-100 text-green-700",
	warning: "border-orange-700 bg-orange-100 text-orange-700",
	error: "border-red-700 bg-red-100 text-red-700",
};
</script>

<template>
	<p class="border p-4 text-base" :class="styles[type]">
		<slot />
	</p>
</template>
