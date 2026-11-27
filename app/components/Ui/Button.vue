<script setup lang="ts">
// Every button and button-styled link: a pill, at least 48 px high.
// Action colors: success (green) commits something (save, create, join,
// accept, send), danger (outlined, red text: delete, leave, logout) and
// danger-solid (the final "yes, delete") remove something. primary (ink) is
// for main actions that only go somewhere (sign in, edit). secondary: paper.
// In the bar above the nav (UiActionBar fixed) nothing is white:
// soft (sand) for the neutral ones, danger-soft (pale red) for removing.
// icon: round, icon only (give it an aria-label). Grows on hover (hover-grow in main.css)
type Variant =
	| "primary"
	| "secondary"
	| "success"
	| "danger"
	| "danger-solid"
	| "soft"
	| "danger-soft";

// onPaper: on a paper surface the paper variants
// turn cream, so they keep their shape
const props = withDefaults(
	defineProps<{
		to?: string;
		variant?: Variant;
		onPaper?: boolean;
		icon?: boolean;
	}>(),
	{ variant: "secondary" },
);

const NuxtLink = resolveComponent("NuxtLink");

// Full class strings so Tailwind can find them
const styles: Record<Variant, string> = {
	primary: "bg-ink text-cream",
	secondary: "bg-paper text-ink",
	success: "bg-green-700 text-paper",
	danger: "bg-paper text-red-700",
	"danger-solid": "bg-red-700 text-paper",
	soft: "bg-sand text-ink",
	"danger-soft": "bg-red-100 text-red-700",
};
const paperStyles: typeof styles = {
	...styles,
	secondary: "bg-cream text-ink",
	danger: "bg-cream text-red-700",
};
const color = computed(
	() => (props.onPaper ? paperStyles : styles)[props.variant],
);
</script>

<template>
	<component
		:is="to ? NuxtLink : 'button'"
		:to="to"
		:type="to ? undefined : 'button'"
		class="inline-flex min-h-12 hover-grow cursor-pointer items-center justify-center gap-2 rounded-pill text-center text-base font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-default disabled:bg-sand disabled:text-muted"
		:class="[color, icon ? 'size-12 shrink-0' : 'px-6']"
	>
		<slot />
	</component>
</template>
