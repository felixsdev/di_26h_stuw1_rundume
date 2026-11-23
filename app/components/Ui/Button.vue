<script setup lang="ts">
// Every button and button-styled link: a pill, at least 48 px high.
// primary: the one main action of a screen (brown). secondary: white, outlined.
// danger: outlined with red text (delete, logout), danger-solid: the final
// "yes, delete". Hover lift (hover-lift in main.css)
type Variant = "primary" | "secondary" | "danger" | "danger-solid";

withDefaults(defineProps<{ to?: string; variant?: Variant }>(), {
	variant: "secondary",
});

const NuxtLink = resolveComponent("NuxtLink");

// Full class strings so Tailwind can find them
const styles: Record<Variant, string> = {
	primary: "border-brown bg-brown text-cream",
	secondary: "border-line bg-white text-ink",
	danger: "border-line bg-white text-red-700",
	"danger-solid": "border-red-700 bg-red-700 text-white",
};
</script>

<template>
	<component
		:is="to ? NuxtLink : 'button'"
		:to="to"
		:type="to ? undefined : 'button'"
		class="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full border px-6 text-center text-base font-bold hover-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown disabled:cursor-default disabled:border-sand disabled:bg-sand disabled:text-muted"
		:class="styles[variant]"
	>
		<slot />
	</component>
</template>
