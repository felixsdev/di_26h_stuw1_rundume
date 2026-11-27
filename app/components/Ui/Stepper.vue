<script setup lang="ts">
// A number picked with − and +: icon on a round sand tile, label and hint on
// the left, − (sand), the value and + (ink) on the right. null = no number:
// shows `emptyLabel` (smaller, same width, so the buttons don't move).
// − below `min` goes to null, + from null starts at `min`
//
//   <UiStepper v-model="max" label="Max. participants" hint="You included"
//     icon="nav:users" empty-label="No limit" :min="2" :max="999" />
const props = defineProps<{
	label: string;
	hint: string;
	icon: string;
	emptyLabel: string;
	min: number;
	max: number;
}>();
const model = defineModel<number | null>({ required: true });

const decrease = () => {
	if (model.value === null) return;
	model.value = model.value <= props.min ? null : model.value - 1;
};
const increase = () => {
	model.value =
		model.value === null ? props.min : Math.min(model.value + 1, props.max);
};

const buttonClass =
	"grid size-12 shrink-0 cursor-pointer place-items-center rounded-pill hover-grow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-default disabled:text-muted";
</script>

<template>
	<div class="flex items-center gap-4">
		<span
			class="grid size-12 shrink-0 place-items-center rounded-pill bg-sand"
			aria-hidden="true"
		>
			<Icon :name="icon" class="size-6" />
		</span>
		<span class="min-w-0 flex-1">
			<span class="block text-sm text-muted">{{ label }}</span>
			<span class="block text-base text-ink">{{ hint }}</span>
		</span>
		<button
			type="button"
			:class="buttonClass"
			class="bg-paper text-ink disabled:bg-sand"
			:disabled="model === null"
			:aria-label="`Fewer: ${label}`"
			@click="decrease"
		>
			<!-- Drawn inline: icons are masks, so their stroke can't be thicker -->
			<svg
				viewBox="0 0 16 16"
				class="size-4"
				fill="none"
				stroke="currentColor"
				stroke-width="2.5"
				stroke-linecap="round"
				aria-hidden="true"
			>
				<path d="M2.2 8.2C5.8 7.8 10.1 7.9 13.8 8.1" />
			</svg>
		</button>
		<output
			class="w-12 text-center font-bold text-ink"
			:class="model === null ? 'text-sm leading-tight' : 'text-section'"
			aria-live="polite"
			:aria-label="label"
		>
			<!-- key: a new value is a new span, so it pops in -->
			<span :key="model ?? -1" class="inline-block motion-safe:animate-pop-in">
				{{ model ?? emptyLabel }}
			</span>
		</output>
		<button
			type="button"
			:class="buttonClass"
			class="bg-ink text-paper disabled:bg-sand"
			:disabled="model !== null && model >= max"
			:aria-label="`More: ${label}`"
			@click="increase"
		>
			<svg
				viewBox="0 0 16 16"
				class="size-4"
				fill="none"
				stroke="currentColor"
				stroke-width="2.5"
				stroke-linecap="round"
				aria-hidden="true"
			>
				<path d="M8.1 2.2C7.9 5.7 7.9 10.1 8 13.8M2.2 8.1C5.8 7.8 10.1 7.9 13.8 8.2" />
			</svg>
		</button>
	</div>
</template>
