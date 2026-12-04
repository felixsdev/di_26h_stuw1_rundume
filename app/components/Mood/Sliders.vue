<script setup lang="ts">
// Mood sliders: one vertical pill per mood (MoodPill), side by side. On
// Discover (the filter, min 0) all the way down means any level (0); in the
// activity form (min MOOD_MIN) every mood always has a level.
// Usage: <MoodSliders v-model="moodFilter" />  <MoodSliders v-model="moods" :min="MOOD_MIN" />
// readonly (activity page): the same pills, shown only, not movable
// Moods and steps come from shared/utils/limits.ts.
// The icon grows with the level (MOODS levels), at 0 it's the mood's own.
// onPaper: on a paper card (activity form and page) the pills are sand
withDefaults(
	defineProps<{ min?: number; onPaper?: boolean; readonly?: boolean }>(),
	{ min: 0 },
);
const model = defineModel<MoodFilter>({ required: true });

const set = (key: MoodKey, value: number) => {
	if (model.value[key] !== value)
		model.value = { ...model.value, [key]: value };
};
</script>

<template>
	<div class="grid grid-cols-3 gap-4" :class="!onPaper && 'pt-4'">
		<MoodPill
			v-for="mood in MOODS"
			:key="mood.key"
			:model-value="model[mood.key]"
			:label="mood.label"
			:icon="mood.icon"
			:levels="mood.levels"
			:min="min"
			:on-paper="onPaper"
			:readonly="readonly"
			@update:model-value="set(mood.key, $event)"
		/>
	</div>
</template>
