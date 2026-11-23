<script setup lang="ts">
// Mood filter on Discover: one vertical pill slider per mood, side by side.
// Drag up to pick a level, all the way down means any level (0).
// Moods and steps come from shared/utils/limits.ts, the same as MoodBar.
// The icon grows with the level (MOODS levels), at 0 it's the mood's own.
// Each pill is a real range input stretched invisibly over the drawing, so
// dragging, tapping and arrow keys work natively.
// Docs: https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Writing_modes/Vertical_controls
const model = defineModel<MoodFilter>({ required: true });

const id = useId();

const set = (key: MoodKey, event: Event) => {
	const value = Number((event.target as HTMLInputElement).value);
	model.value = { ...model.value, [key]: value };
};

// Read out by screen readers: "Any", "2 / 3"
const levelText = (value: number) => (value ? `${value} / ${MOOD_MAX}` : "Any");
</script>

<template>
	<div class="grid grid-cols-3 gap-4 pt-4">
		<div
			v-for="mood in MOODS"
			:key="mood.key"
			class="flex flex-col items-center gap-5"
		>
			<!-- At 0 (any level) it looks off: an empty dashed pill, faint icon,
			     muted label. border-2 on both states, so the size never changes -->
			<label
				:for="`${id}-${mood.key}`"
				class="text-base font-medium transition-colors duration-300"
				:class="model[mood.key] ? 'text-ink' : 'text-muted'"
			>
				{{ mood.label }}
			</label>

			<div
				class="relative h-48 w-16 overflow-hidden rounded-full border-2 transition-colors duration-300 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
				:class="
					model[mood.key]
						? 'border-transparent bg-white shadow-lg'
						: 'border-dashed border-muted/40 bg-transparent'
				"
			>
				<!-- Fill grows from the bottom, one step per level -->
				<span
					class="absolute inset-x-0 bottom-0 bg-dot transition-[height] duration-300"
					:style="{ height: `${(model[mood.key] / MOOD_MAX) * 100}%` }"
					aria-hidden="true"
				/>
				<Icon
					:name="mood.levels[model[mood.key] - MOOD_MIN] ?? mood.icon"
					class="absolute top-4 left-1/2 size-6 -translate-x-1/2 transition-colors duration-300"
					:class="model[mood.key] ? 'text-ink' : 'text-muted/50'"
					aria-hidden="true"
				/>
				<!-- vertical-lr turns the range upright, rtl puts 0 at the bottom.
				     touch-none: a drag moves the slider, not the sheet -->
				<input
					:id="`${id}-${mood.key}`"
					type="range"
					:min="0"
					:max="MOOD_MAX"
					step="1"
					:value="model[mood.key]"
					:aria-valuetext="levelText(model[mood.key])"
					class="absolute inset-0 size-full cursor-pointer touch-none opacity-0 [direction:rtl] [writing-mode:vertical-lr]"
					@input="set(mood.key, $event)"
				/>
			</div>
		</div>
	</div>
</template>
