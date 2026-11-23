<script setup lang="ts">
// Mood input of the activity form, drawn like MoodBar: a pill track with one
// segment per level, filled brown up to the value. Tap a segment, or use the
// arrow keys (hidden radios).
// The range MOOD_MIN–MOOD_MAX comes from shared/utils/limits.ts, the same values the API checks
defineProps<{ label: string }>();
const model = defineModel<number>({ required: true });

// Links the label to the radio group and groups the radios by name
const id = useId();
</script>

<template>
	<div class="space-y-2">
		<div class="flex justify-between text-base">
			<span :id="id" class="font-medium">{{ label }}</span>
			<span class="text-muted">{{ model }} / {{ MOOD_MAX }}</span>
		</div>

		<div
			role="radiogroup"
			:aria-labelledby="id"
			class="flex gap-1 rounded-full bg-line p-1"
		>
			<!-- -my-3 + py-3: a 44 px tap area without changing the layout -->
			<label
				v-for="step in MOOD_STEPS"
				:key="step"
				class="-my-3 flex-1 cursor-pointer rounded-full py-3 has-focus-visible:outline-2 has-focus-visible:outline-brown"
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
					:class="step <= model ? 'bg-brown' : 'bg-white'"
				/>
				<span class="sr-only">{{ step }}</span>
			</label>
		</div>
	</div>
</template>
