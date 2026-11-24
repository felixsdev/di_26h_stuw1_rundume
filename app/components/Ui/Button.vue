<script setup lang="ts">
// Every button and button-styled link: a pill, at least 48 px high.
// Action colors: success (green) commits something (save, create, join,
// accept, send), danger (outlined, red text: delete, leave, logout) and
// danger-solid (the final "yes, delete") remove something. primary (ink) is
// for main actions that only go somewhere (sign in, edit). secondary: white. Grows on hover (hover-grow in main.css)
type Variant = "primary" | "secondary" | "success" | "danger" | "danger-solid";

withDefaults(defineProps<{ to?: string; variant?: Variant }>(), {
	variant: "secondary",
});

const NuxtLink = resolveComponent("NuxtLink");

// Full class strings so Tailwind can find them
const styles: Record<Variant, string> = {
	primary: "border-ink bg-ink text-cream",
	secondary: "border-line bg-white text-ink",
	success: "border-green-700 bg-green-700 text-white",
	danger: "border-line bg-white text-red-700",
	"danger-solid": "border-red-700 bg-red-700 text-white",
};
</script>

<template>
	<component
		:is="to ? NuxtLink : 'button'"
		:to="to"
		:type="to ? undefined : 'button'"
		class="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full border px-6 text-center text-base font-bold hover-grow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-default disabled:border-sand disabled:bg-sand disabled:text-muted"
		:class="styles[variant]"
	>
		<slot />
	</component>
</template>
