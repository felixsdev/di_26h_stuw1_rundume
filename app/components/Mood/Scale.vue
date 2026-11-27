<script setup lang="ts">
// Mood input of the activity form: icon and label, then a slider. Paper
// track, ink fill up to the value, a dot at each level and a round ink knob
// that snaps to them. A native range input lies over it, invisible, so
// dragging, tapping and the arrow keys work everywhere.
// Docs: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/range
// The range MOOD_MIN–MOOD_MAX comes from shared/utils/limits.ts, the same values the API checks
defineProps<{ label: string; icon: string }>();
const model = defineModel<number>({ required: true });

// Position of a level along the track, 0–100 %
const percent = (step: number) =>
	((step - MOOD_MIN) / (MOOD_MAX - MOOD_MIN)) * 100;

const id = useId();
</script>

<template>
	<div class="flex items-center gap-4">
		<label
			:for="id"
			class="flex w-28 shrink-0 items-center gap-2 text-base font-medium"
		>
			<Icon :name="icon" class="size-5 shrink-0" aria-hidden="true" />
			{{ label }}
		</label>
		<!-- h-11: the touch target. px-3: room for half the knob at both ends -->
		<div class="group relative h-11 flex-1 px-3">
			<div class="relative top-1/2 h-3 -translate-y-1/2 rounded-pill bg-paper">
				<span
					class="absolute inset-y-0 left-0 rounded-pill bg-ink transition-[width] duration-300 ease-out motion-reduce:transition-none"
					:style="{ width: `${percent(model)}%` }"
				/>
				<span
					v-for="step in MOOD_STEPS"
					:key="step"
					class="absolute top-1/2 size-1.5 -translate-1/2 rounded-pill"
					:class="step <= model ? 'bg-paper' : 'bg-line'"
					:style="{ left: `${percent(step)}%` }"
					aria-hidden="true"
				/>
				<span
					class="absolute top-1/2 size-7 -translate-1/2 rounded-pill border-4 border-paper bg-ink transition-[left,scale] duration-300 ease-out group-hover:scale-110 group-has-focus-visible:outline-2 group-has-focus-visible:outline-offset-2 group-has-focus-visible:outline-ink group-has-active:scale-90 group-has-active:duration-100 motion-reduce:transition-none"
					:style="{ left: `${percent(model)}%` }"
					aria-hidden="true"
				/>
			</div>
			<input
				:id="id"
				v-model.number="model"
				type="range"
				:min="MOOD_MIN"
				:max="MOOD_MAX"
				step="1"
				:aria-valuetext="`${model} of ${MOOD_MAX}`"
				class="absolute inset-0 size-full cursor-pointer opacity-0"
			/>
		</div>
	</div>
</template>
