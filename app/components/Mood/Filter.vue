<script setup lang="ts">
// Pick mood levels to filter by (Discover). Tap a level to add it, tap again to
// remove it. A mood with no level picked matches any level.
// Moods and steps come from shared/utils/limits.ts, the same as MoodScale
const model = defineModel<MoodFilter>({ required: true });

// Links each mood's label to its group of buttons
const id = useId();

const toggle = (key: MoodKey, step: number) => {
	const picked = model.value[key];
	model.value = {
		...model.value,
		[key]: picked.includes(step)
			? picked.filter((s) => s !== step)
			: [...picked, step],
	};
};
</script>

<template>
	<div class="space-y-4">
		<div v-for="mood in MOODS" :key="mood.key" class="space-y-2">
			<p :id="`${id}-${mood.key}`" class="text-base">
				{{ mood.label }}
			</p>
			<div
				role="group"
				:aria-labelledby="`${id}-${mood.key}`"
				class="flex gap-2"
			>
				<UiButton
					v-for="step in MOOD_STEPS"
					:key="step"
					class="flex-1"
					:pressed="model[mood.key].includes(step)"
					@click="toggle(mood.key, step)"
				>
					{{ step }} / {{ MOOD_MAX }}
				</UiButton>
			</div>
		</div>
	</div>
</template>
