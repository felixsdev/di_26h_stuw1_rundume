<script setup lang="ts">
// Mood input of the activity form, drawn exactly like MoodBar (activity page):
// icon and label on one row, then a paper pill with one segment per
// level, ink up to the value, the rest sand. Tap a segment, or use
// the arrow keys (hidden radios).
// The range MOOD_MIN–MOOD_MAX comes from shared/utils/limits.ts, the same values the API checks
defineProps<{ label: string; icon: string }>();
const model = defineModel<number>({ required: true });

// Links the label to the radio group and groups the radios by name
const id = useId();
</script>

<template>
	<div class="flex items-center gap-4">
		<p
			:id="id"
			class="flex w-28 shrink-0 items-center gap-2 text-base font-medium"
		>
			<Icon :name="icon" class="size-5 shrink-0" aria-hidden="true" />
			{{ label }}
		</p>
		<div
			role="radiogroup"
			:aria-labelledby="id"
			class="flex flex-1 gap-1 rounded-pill bg-paper p-1"
		>
			<!-- -my-3 + py-3: a 44 px tap area without changing the layout -->
			<label
				v-for="step in MOOD_STEPS"
				:key="step"
				class="group -my-3 flex-1 cursor-pointer rounded-pill py-3 has-focus-visible:outline-2 has-focus-visible:outline-ink"
			>
				<input
					v-model="model"
					type="radio"
					:name="id"
					:value="step"
					class="sr-only"
				/>
				<span
					class="block h-5 rounded-pill transition-[background-color,scale] duration-300 ease-out group-active:scale-y-75 group-active:duration-100 motion-reduce:transition-none"
					:class="step <= model ? 'bg-ink' : 'bg-sand'"
				/>
				<span class="sr-only">{{ step }}</span>
			</label>
		</div>
	</div>
</template>
