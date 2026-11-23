<script setup lang="ts">
// Mood filter on Discover: one vertical pill slider per mood, side by side.
// Drag up to pick a level, all the way down means any level (0).
// Moods and steps come from shared/utils/limits.ts, the same as MoodBar.
// The icon grows with the level (MOODS levels), at 0 it's the mood's own.
// Touch and mouse: tap anywhere on a pill to jump to that level, or drag
// (iOS Safari only moves a native range by its thumb, so the pill handles the
// pointer itself). Keyboard and screen readers: a hidden range input per pill.
const model = defineModel<MoodFilter>({ required: true });

const id = useId();

const set = (key: MoodKey, value: number) => {
	if (model.value[key] !== value)
		model.value = { ...model.value, [key]: value };
};

// The pill is split into equal bands, bottom = 0 (any) up to MOOD_MAX
let pill: DOMRect | null = null;
const levelAt = (y: number) => {
	if (!pill) return 0;
	const band = Math.floor(((pill.bottom - y) / pill.height) * (MOOD_MAX + 1));
	return Math.min(Math.max(band, 0), MOOD_MAX);
};

const onPointerDown = (key: MoodKey, event: PointerEvent) => {
	if (event.button !== 0) return;
	const element = event.currentTarget as HTMLElement;
	pill = element.getBoundingClientRect();
	// Keeps the moves coming when the finger leaves the pill
	element.setPointerCapture(event.pointerId);
	set(key, levelAt(event.clientY));
};

const onPointerMove = (key: MoodKey, event: PointerEvent) => {
	if (pill) set(key, levelAt(event.clientY));
};

const onPointerUp = () => {
	pill = null;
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

			<!-- touch-none: a drag moves the level, not the sheet or the page -->
			<div
				class="relative h-48 w-16 cursor-pointer touch-none overflow-hidden rounded-full border-2 transition-colors duration-300 select-none has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
				:class="
					model[mood.key]
						? 'border-transparent bg-white shadow-lg'
						: 'border-dashed border-muted/40 bg-transparent'
				"
				@pointerdown="onPointerDown(mood.key, $event)"
				@pointermove="onPointerMove(mood.key, $event)"
				@pointerup="onPointerUp"
				@pointercancel="onPointerUp"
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
				<!-- Keyboard (arrow keys) and screen readers only: the pill above
				     handles taps and drags -->
				<input
					:id="`${id}-${mood.key}`"
					type="range"
					:min="0"
					:max="MOOD_MAX"
					step="1"
					:value="model[mood.key]"
					:aria-valuetext="levelText(model[mood.key])"
					aria-orientation="vertical"
					class="sr-only"
					@input="
						set(mood.key, Number(($event.target as HTMLInputElement).value))
					"
				/>
			</div>
		</div>
	</div>
</template>
