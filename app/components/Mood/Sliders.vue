<script setup lang="ts">
// Mood sliders: one vertical pill per mood, side by side. On Discover (the
// filter, min 0) all the way down means any level (0); in the activity form
// (min MOOD_MIN) every mood always has a level.
// Usage: <MoodSliders v-model="moodFilter" />  <MoodSliders v-model="moods" :min="MOOD_MIN" />
// readonly (activity page): the same pills, shown only, not movable
// Moods and steps come from shared/utils/limits.ts.
// The icon grows with the level (MOODS levels), at 0 it's the mood's own.
// Touch and mouse: tap anywhere on a pill to jump to that level, or drag
// (iOS Safari only moves a native range by its thumb, so the pill handles the
// pointer itself). Keyboard and screen readers: a hidden range input per pill.
// onPaper: on a paper card (activity form and page) the pills are sand
const props = withDefaults(
	defineProps<{ min?: number; onPaper?: boolean; readonly?: boolean }>(),
	{ min: 0 },
);
const model = defineModel<MoodFilter>({ required: true });

const id = useId();

const set = (key: MoodKey, value: number) => {
	if (model.value[key] !== value)
		model.value = { ...model.value, [key]: value };
};

// The pill is split into equal bands, bottom = min up to MOOD_MAX
let pill: DOMRect | null = null;
const levelAt = (y: number) => {
	if (!pill) return props.min;
	const bands = MOOD_MAX - props.min + 1;
	const band = Math.floor(((pill.bottom - y) / pill.height) * bands);
	return props.min + Math.min(Math.max(band, 0), bands - 1);
};

const onPointerDown = (key: MoodKey, event: PointerEvent) => {
	if (props.readonly || event.button !== 0) return;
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
const { t } = useI18n();
const levelText = (value: number) =>
	value ? t("moods.level", { value, max: MOOD_MAX }) : t("moods.any");
</script>

<template>
	<div class="grid grid-cols-3 gap-4" :class="!onPaper && 'pt-4'">
		<div
			v-for="mood in MOODS"
			:key="mood.key"
			class="flex flex-col items-center gap-5"
		>
			<!-- At 0 (any level) it looks off: an empty sand pill, faint icon,
			     muted label -->
			<component
				:is="readonly ? 'p' : 'label'"
				:for="readonly ? undefined : `${id}-${mood.key}`"
				class="text-base font-medium transition-colors duration-300"
				:class="model[mood.key] ? 'text-ink' : 'text-muted'"
				:aria-hidden="readonly || undefined"
			>
				{{ $t(mood.label) }}
			</component>

			<!-- touch-none: a drag moves the level, not the sheet or the page -->
			<div
				class="relative h-48 w-16 overflow-hidden rounded-pill transition-colors duration-300 select-none has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
				:class="[
					model[mood.key] ? (onPaper ? 'bg-sand' : 'bg-paper') : 'bg-sand',
					!readonly && 'cursor-pointer touch-none',
				]"
				:role="readonly ? 'img' : undefined"
				:aria-label="
					readonly
						? `${$t(mood.label)}: ${levelText(model[mood.key])}`
						: undefined
				"
				@pointerdown="onPointerDown(mood.key, $event)"
				@pointermove="onPointerMove(mood.key, $event)"
				@pointerup="onPointerUp"
				@pointercancel="onPointerUp"
			>
				<!-- Ink fill grows from the bottom, one step per level (ink like
				     chosen chips). At the top level it reaches the icon,
				     which turns cream -->
				<span
					class="absolute inset-x-0 bottom-0 bg-ink transition-[height] duration-300"
					:style="{ height: `${(model[mood.key] / MOOD_MAX) * 100}%` }"
					aria-hidden="true"
				/>
				<Icon
					:name="mood.levels[model[mood.key] - MOOD_MIN] ?? mood.icon"
					class="absolute top-4 left-1/2 size-6 -translate-x-1/2 transition-colors duration-300"
					:class="
						model[mood.key] === MOOD_MAX
							? 'text-cream'
							: model[mood.key]
								? 'text-ink'
								: 'text-muted/50'
					"
					aria-hidden="true"
				/>
				<!-- Keyboard (arrow keys) and screen readers only: the pill above
				     handles taps and drags -->
				<input
					v-if="!readonly"
					:id="`${id}-${mood.key}`"
					type="range"
					:min="min"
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
