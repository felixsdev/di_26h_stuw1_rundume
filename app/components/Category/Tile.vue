<script setup lang="ts">
// Square category tile: icon on its blob on top, name at the bottom.
// A link with `to`, otherwise a button. `selected` makes it a toggle
// (aria-pressed): ink border and a check in the corner
const props = defineProps<{
	slug: string;
	icon: string;
	name: string;
	to?: string;
	selected?: boolean;
}>();

const NuxtLink = resolveComponent("NuxtLink");
</script>

<template>
	<component
		:is="to ? NuxtLink : 'button'"
		:to="to"
		:type="to ? undefined : 'button'"
		:aria-pressed="props.selected"
		class="relative flex size-28 hover-grow cursor-pointer flex-col justify-between rounded-card border border-line bg-white p-3 text-left focus-visible:outline-2 focus-visible:outline-ink aria-pressed:border-2 aria-pressed:border-ink aria-pressed:p-[11px]"
	>
		<CategoryIcon :slug="slug" :icon="icon" class="size-14" />
		<span class="text-sm leading-tight font-bold text-ink">{{ name }}</span>
		<span
			v-if="selected"
			class="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-ink text-cream"
			aria-hidden="true"
		>
			<Icon name="lucide:check" class="size-4" />
		</span>
	</component>
</template>
