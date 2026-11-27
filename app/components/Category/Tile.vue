<script setup lang="ts">
// Square category tile: icon on its blob on top, name at the bottom.
// A link with `to`, otherwise a button. `selected` makes it a toggle
// (aria-pressed): ink edge and a check in the corner. disabled (falls
// through to the button): sand, e.g. when the most categories are chosen.
// onPaper: on a paper card the tile is cream
const props = defineProps<{
	slug: string;
	icon: string;
	name: string;
	to?: string;
	selected?: boolean;
	onPaper?: boolean;
}>();

const NuxtLink = resolveComponent("NuxtLink");
</script>

<template>
	<component
		:is="to ? NuxtLink : 'button'"
		:to="to"
		:type="to ? undefined : 'button'"
		:aria-pressed="props.selected"
		:class="onPaper ? 'bg-cream' : 'bg-paper'"
		class="relative flex size-28 hover-grow cursor-pointer flex-col justify-between rounded-card border-2 border-transparent p-[10px] text-left focus-visible:outline-2 focus-visible:outline-ink disabled:cursor-default disabled:bg-sand aria-pressed:border-ink"
	>
		<CategoryIcon :slug="slug" :icon="icon" class="size-14" />
		<span class="text-sm leading-tight font-bold text-ink">{{ name }}</span>
		<span
			v-if="selected"
			class="absolute top-2 right-2 grid size-6 place-items-center rounded-pill bg-ink text-cream motion-safe:animate-pop-in"
			aria-hidden="true"
		>
			<Icon name="nav:check" class="size-4" />
		</span>
	</component>
</template>
