<script setup lang="ts">
type Color = "gray" | "green" | "orange" | "red";

const props = withDefaults(
	defineProps<{ to?: string; pressed?: boolean; color?: Color }>(),
	{ pressed: undefined, color: "gray" },
);

const NuxtLink = resolveComponent("NuxtLink");

// Dark when toggled on, or when the link points to the current page (NuxtLink adds aria-current itself)
const route = useRoute();
const current = computed(() => !!props.to && route.path === props.to);
const dark = computed(() => props.pressed || current.value);

// Full class strings so Tailwind can find them. Light: tinted, dark: solid.
const styles: Record<Color, { light: string; dark: string }> = {
	gray: {
		light: "border-gray-200 bg-gray-50 text-gray-950",
		dark: "border-gray-950 bg-gray-950 text-gray-50",
	},
	green: {
		light: "border-green-700 bg-green-100 text-green-700",
		dark: "border-green-700 bg-green-700 text-gray-50",
	},
	orange: {
		light: "border-orange-700 bg-orange-100 text-orange-700",
		dark: "border-orange-700 bg-orange-700 text-gray-50",
	},
	red: {
		light: "border-red-700 bg-red-100 text-red-700",
		dark: "border-red-700 bg-red-700 text-gray-50",
	},
};

// Hover lifts with a drop shadow, colors stay. A link to the current page has no hover.
const hover = "transition-shadow duration-300 hover:shadow-lg disabled:shadow-none";
</script>

<template>
	<component
		:is="to ? NuxtLink : 'button'"
		:to="to"
		:type="to ? undefined : 'button'"
		:aria-pressed="pressed"
		class="inline-flex cursor-pointer items-center justify-center gap-2 border px-4 disabled:cursor-default py-2 text-center text-sm font-semibold disabled:border-gray-200 disabled:bg-gray-200 disabled:text-gray-500"
		:class="[dark ? styles[color].dark : styles[color].light, !current && hover]"
	>
		<slot />
	</component>
</template>
