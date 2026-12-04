<script setup lang="ts">
// Every button and button-styled link: a pill, at least 48 px high.
// primary (ink): main actions (join, request, chat, sign in). success (green)
// saves something (save, create, accept, send). danger-solid (red) only for
// the "Yes, …" button of a confirmation (delete, leave, decline). Everything
// else is secondary (paper), also removing actions like delete or leave
// that ask first. In the bottom bar (UiActionBar fixed) nothing is
// white: soft (sand).
// icon: round, icon only (give it an aria-label). Grows on hover (hover-grow in main.css)
type Variant =
	| "primary"
	| "secondary"
	| "success"
	| "danger-solid"
	| "soft";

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
	"danger-solid": "bg-red-700 text-paper",
	soft: "bg-sand text-ink",
};
const paperStyles: typeof styles = {
	...styles,
	secondary: "bg-cream text-ink",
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
		class="inline-flex min-h-12 hover-grow cursor-pointer items-center justify-center gap-2 rounded-pill text-center text-base leading-tight font-bold text-balance *:shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-default disabled:bg-sand disabled:text-muted"
		:class="[color, icon ? 'size-12 shrink-0' : 'px-6']"
	>
		<slot />
	</component>
</template>
