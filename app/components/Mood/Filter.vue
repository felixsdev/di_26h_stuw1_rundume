<script setup lang="ts">
// Pick mood levels to filter by (Discover). Tap a level to add it, tap again to
// remove it. A mood with no level picked matches any level.
// Steps MOOD_MIN–MOOD_MAX, the same as MoodScale (shared/utils/limits.ts)
const model = defineModel<MoodFilter>({ required: true });

const moods: { key: MoodKey; label: string }[] = [
	{ key: "mood_energy", label: "Energy" },
	{ key: "mood_social", label: "Social" },
	{ key: "mood_adventure", label: "Adventure" },
];

const steps = Array.from(
	{ length: MOOD_MAX - MOOD_MIN + 1 },
	(_, i) => MOOD_MIN + i,
);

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
		<div v-for="mood in moods" :key="mood.key" class="space-y-2">
			<p :id="`${id}-${mood.key}`" class="text-base">
				{{ mood.label }}
			</p>
			<div
				role="group"
				:aria-labelledby="`${id}-${mood.key}`"
				class="grid gap-2"
				:style="{ gridTemplateColumns: `repeat(${steps.length}, 1fr)` }"
			>
				<UiButton
					v-for="step in steps"
					:key="step"
					:pressed="model[mood.key].includes(step)"
					@click="toggle(mood.key, step)"
				>
					{{ step }} / {{ MOOD_MAX }}
				</UiButton>
			</div>
		</div>
	</div>
</template>
