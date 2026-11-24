<script setup lang="ts">
// Mood input of the activity form, drawn exactly like MoodBar (activity page):
// icon and label on one row, then a mood-track pill with one segment per
// level, mood-fill up to the value, the rest mood-empty. Tap a segment, or use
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
			class="flex flex-1 gap-1 rounded-full bg-mood-track p-1"
		>
			<!-- -my-3 + py-3: a 44 px tap area without changing the layout -->
			<label
				v-for="step in MOOD_STEPS"
				:key="step"
				class="-my-3 flex-1 cursor-pointer rounded-full py-3 has-focus-visible:outline-2 has-focus-visible:outline-ink"
			>
				<input
					v-model="model"
					type="radio"
					:name="id"
					:value="step"
					class="sr-only"
				/>
				<span
					class="block h-5 rounded-full transition-colors duration-300"
					:class="step <= model ? 'bg-mood-fill' : 'bg-mood-empty'"
				/>
				<span class="sr-only">{{ step }}</span>
			</label>
		</div>
	</div>
</template>
