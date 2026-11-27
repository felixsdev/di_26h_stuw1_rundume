<script setup lang="ts">
// Message box for the four states: info, success, warning, error
type Type = "info" | "success" | "warning" | "error";

withDefaults(defineProps<{ type?: Type }>(), { type: "info" });

// Full class strings so Tailwind can find them
const styles: Record<Type, string> = {
	info: "bg-sand text-ink",
	success: "bg-green-100 text-green-700",
	warning: "bg-orange-100 text-orange-700",
	error: "bg-red-100 text-red-700",
};
</script>

<template>
	<p
		class="rounded-small p-4 text-base motion-safe:animate-fade-in"
		:class="styles[type]"
	>
		<slot />
	</p>
</template>
