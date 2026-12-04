<script setup lang="ts">
// One vertical mood pill of MoodSliders, built to feel snappy:
// - Drag anywhere: the fill follows the finger 1:1 (no transition) and moves
//   from where you grabbed it, nothing jumps. A light magnet pulls it towards
//   the nearest level. The level (v-model) updates live while dragging.
// - Tap: jumps to the tapped level (the pill is split into equal bands).
// - Pressed it grows a little, past the ends it stretches like rubber and
//   springs back. Let go with a flick and it lands where the swing points.
// - Every new level: the icon hops and the phone ticks (haptics).
// - Keyboard and screen readers: a hidden range input.
// - prefers-reduced-motion: no press, no hop, no overshoot.
// readonly: the same pill, shown only.
// Ink fill like chosen chips. At the top level it reaches the icon, which
// turns cream. At 0 (any level) it looks off: sand pill, faint icon, muted label.
const props = withDefaults(
	defineProps<{
		label: string;
		icon: string;
		levels: string[];
		min?: number;
		onPaper?: boolean;
		readonly?: boolean;
	}>(),
	{ min: 0 },
);
const level = defineModel<number>({ required: true });

const id = useId();
const hit = useTemplateRef("hit");

// Read out by screen readers: "Any", "2 / 3"
const { t } = useI18n();
const levelText = (value: number) =>
	value ? t("moods.level", { value, max: MOOD_MAX }) : t("moods.any");

// Fill height 0…1. Level L fills L / MOOD_MAX, so the lowest fill is min / MOOD_MAX
const clamp = (x: number) => Math.min(1, Math.max(props.min / MOOD_MAX, x));
const levelOf = (x: number) => Math.round(clamp(x) * MOOD_MAX);
const fillOf = (value: number) => clamp(value / MOOD_MAX);

const fill = ref(fillOf(level.value));
// Level on screen, ahead of the model while the parent updates
const shown = ref(level.value);
// px past an end: + above the top, − below the bottom
const stretch = ref(0);
// Which end was stretched last (keeps the origin while it springs back)
const side = ref(1);
const hop = ref(0);
const pressed = ref(false);
const height = ref(192);

// Springs, run per animation frame (not reactive)
const STIFFNESS = 520;
const MAX_STRETCH = 24;
let fillSpeed = 0;
let stretchSpeed = 0;
let hopSpeed = 0;
let target: number | null = null;
let frameId = 0;
let lastTime = 0;
let reduce = false;

type Drag = {
	startY: number;
	startFill: number;
	zoom: number;
	top: number;
	bottom: number;
	startTime: number;
	moved: boolean;
	lastY: number;
	lastTime: number;
	speed: number;
};
let drag: Drag | null = null;

// Haptics. Android: navigator.vibrate. iOS Safari 17.4+: toggling a hidden
// switch checkbox ticks the Taptic Engine (ticks while dragging may not always
// arrive, the one on release does)
let switchLabel: HTMLLabelElement | null = null;
const haptic = () => {
	try {
		if (typeof navigator.vibrate === "function") {
			navigator.vibrate(8);
			return;
		}
		if (!switchLabel) {
			switchLabel = document.createElement("label");
			const input = document.createElement("input");
			input.type = "checkbox";
			input.setAttribute("switch", "");
			switchLabel.appendChild(input);
			switchLabel.style.display = "none";
			switchLabel.setAttribute("aria-hidden", "true");
			document.body.appendChild(switchLabel);
		}
		switchLabel.click();
	} catch {
		// Haptics are a bonus, never needed
	}
};

// Soft stretch that never passes MAX_STRETCH
const rubber = (x: number) =>
	(1 - 1 / ((x * 0.55) / MAX_STRETCH + 1)) * MAX_STRETCH;

const spring = (
	x: number,
	speed: number,
	to: number,
	stiffness: number,
	damping: number,
	dt: number,
): [number, number] => {
	const friction = 2 * Math.sqrt(stiffness) * damping;
	speed += (-stiffness * (x - to) - friction * speed) * dt;
	return [x + speed * dt, speed];
};

const frame = (now: number) => {
	const dt = Math.min(0.032, Math.max(0.001, (now - lastTime) / 1000));
	lastTime = now;
	let active = false;

	if (target !== null && !drag) {
		[fill.value, fillSpeed] = spring(
			fill.value,
			fillSpeed,
			target,
			STIFFNESS,
			reduce ? 1 : 0.78,
			dt,
		);
		if (Math.abs(fill.value - target) < 0.0008 && Math.abs(fillSpeed) < 0.02) {
			fill.value = target;
			fillSpeed = 0;
			target = null;
		} else active = true;
	}

	if (!drag && (stretch.value !== 0 || stretchSpeed !== 0)) {
		[stretch.value, stretchSpeed] = spring(
			stretch.value,
			stretchSpeed,
			0,
			STIFFNESS * 1.3,
			reduce ? 1 : 0.5,
			dt,
		);
		if (Math.abs(stretch.value) < 0.2 && Math.abs(stretchSpeed) < 2) {
			stretch.value = 0;
			stretchSpeed = 0;
		} else active = true;
	}

	if (hop.value !== 0 || hopSpeed !== 0) {
		[hop.value, hopSpeed] = spring(hop.value, hopSpeed, 0, 900, 0.35, dt);
		if (Math.abs(hop.value) < 0.002 && Math.abs(hopSpeed) < 0.05) {
			hop.value = 0;
			hopSpeed = 0;
		} else active = true;
	}

	frameId = active ? requestAnimationFrame(frame) : 0;
};

const animate = () => {
	if (frameId) return;
	lastTime = performance.now();
	frameId = requestAnimationFrame(frame);
};

// A new level: show it, set the model, hop and tick
const reach = (x: number) => {
	const value = levelOf(x);
	if (value === shown.value) return;
	shown.value = value;
	level.value = value;
	if (!reduce) hopSpeed += 7;
	haptic();
	animate();
};

const onPointerDown = (event: PointerEvent) => {
	if (props.readonly || event.button !== 0) return;
	const element = event.currentTarget as HTMLElement;
	const rect = element.getBoundingClientRect();
	height.value = element.offsetHeight || height.value;
	// Keeps the moves coming when the finger leaves the pill
	element.setPointerCapture(event.pointerId);
	const now = performance.now();
	drag = {
		startY: event.clientY,
		startFill: clamp(fill.value),
		zoom: rect.height / height.value || 1,
		top: rect.top,
		bottom: rect.bottom,
		startTime: now,
		moved: false,
		lastY: event.clientY,
		lastTime: now,
		speed: 0,
	};
	// Grabbable mid-animation
	target = null;
	fillSpeed = 0;
	stretchSpeed = 0;
	fill.value = clamp(fill.value);
	pressed.value = !reduce;
	event.preventDefault();
};

const onPointerMove = (event: PointerEvent) => {
	if (!drag) return;
	const now = performance.now();
	const dy = (event.clientY - drag.startY) / drag.zoom;
	if (Math.abs(dy) > 3) drag.moved = true;

	// Smoothed speed in fill per second, for the flick on release
	const step = -(event.clientY - drag.lastY) / drag.zoom / height.value;
	const instant = step / (Math.max(1, now - drag.lastTime) / 1000);
	drag.speed = drag.speed * 0.6 + instant * 0.4;
	drag.lastY = event.clientY;
	drag.lastTime = now;

	const low = props.min / MOOD_MAX;
	const raw = drag.startFill - dy / height.value;
	if (raw > 1) {
		fill.value = 1;
		stretch.value = rubber((raw - 1) * height.value);
	} else if (raw < low) {
		fill.value = low;
		stretch.value = -rubber((low - raw) * height.value);
	} else {
		// Light magnet towards the nearest level
		fill.value = raw + (fillOf(levelOf(raw)) - raw) * 0.35;
		stretch.value = 0;
	}
	if (stretch.value !== 0) side.value = Math.sign(stretch.value);
	reach(fill.value);
};

const release = (tapY: number | null) => {
	const current = drag;
	if (!current) return;
	drag = null;
	pressed.value = false;
	const now = performance.now();
	// Finger stood still before letting go: no flick
	if (now - current.lastTime > 90) current.speed = 0;

	if (tapY !== null && !current.moved && now - current.startTime < 350) {
		// Tap: the pill is split into equal bands, bottom = min up to MOOD_MAX
		const bands = MOOD_MAX - props.min + 1;
		const band = Math.floor(
			((current.bottom - tapY) / (current.bottom - current.top)) * bands,
		);
		target = fillOf(props.min + Math.min(Math.max(band, 0), bands - 1));
		fillSpeed = 0;
	} else {
		// Land on the level the swing points to
		target = fillOf(levelOf(fill.value + current.speed * 0.12));
		fillSpeed = Math.max(-4, Math.min(4, current.speed)) * 0.5;
	}
	reach(target);
	animate();
};

const onInput = (event: Event) => {
	target = fillOf(Number((event.target as HTMLInputElement).value));
	reach(target);
	animate();
};

// Changed from outside (reset, other pill on the same model): spring there
watch(level, (value) => {
	if (drag) return;
	shown.value = value;
	const to = fillOf(value);
	if (target === to || (target === null && fill.value === to)) return;
	target = to;
	animate();
});

onMounted(() => {
	reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	height.value = hit.value?.offsetHeight || height.value;
});

onBeforeUnmount(() => {
	if (frameId) cancelAnimationFrame(frameId);
	switchLabel?.remove();
});

// Stretching makes the pill longer and a bit thinner, from the other end
const scale = computed(() => {
	const amount = (stretch.value * side.value) / height.value;
	return { x: 1 - amount * 0.3, y: 1 + amount };
});

const pressStyle = computed(() => ({
	transform: `scale(${pressed.value ? 1.06 : 1})`,
	transition: pressed.value
		? "transform 140ms cubic-bezier(0.2, 0, 0, 1)"
		: "transform 460ms cubic-bezier(0.34, 1.56, 0.64, 1)",
}));

const pillStyle = computed(() => ({
	transformOrigin: side.value > 0 ? "50% 100%" : "50% 0%",
	transform: `scale(${scale.value.x}, ${scale.value.y})`,
}));

const fillStyle = computed(() => ({
	transform: `translateY(${(1 - clamp(fill.value)) * 100}%)`,
}));

// Undoes the stretch so the icon keeps its shape, plus the hop
const iconStyle = computed(() => {
	const size = 1 + hop.value;
	return {
		transform: `scale(${size / scale.value.x}, ${size / scale.value.y})`,
	};
});
</script>

<template>
	<div class="flex flex-col items-center gap-5">
		<component
			:is="readonly ? 'p' : 'label'"
			:for="readonly ? undefined : id"
			class="text-base font-medium transition-colors duration-150"
			:class="shown ? 'text-ink' : 'text-muted'"
			:aria-hidden="readonly || undefined"
		>
			{{ $t(label) }}
		</component>

		<!-- touch-none: a drag moves the level, not the sheet or the page -->
		<div
			ref="hit"
			class="relative h-48 w-16 rounded-pill select-none has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
			:class="!readonly && 'cursor-grab touch-none active:cursor-grabbing'"
			:role="readonly ? 'img' : undefined"
			:aria-label="readonly ? `${$t(label)}: ${levelText(level)}` : undefined"
			@pointerdown="onPointerDown"
			@pointermove="onPointerMove"
			@pointerup="release($event.clientY)"
			@pointercancel="release(null)"
		>
			<div class="size-full will-change-transform" :style="pressStyle">
				<div
					class="relative size-full overflow-hidden rounded-pill transition-colors duration-150 will-change-transform"
					:class="shown ? (onPaper ? 'bg-sand' : 'bg-paper') : 'bg-sand'"
					:style="pillStyle"
				>
					<span
						class="absolute inset-0 bg-ink will-change-transform"
						:style="fillStyle"
						aria-hidden="true"
					/>
					<span
						class="absolute inset-x-0 top-4 flex justify-center"
						:style="iconStyle"
						aria-hidden="true"
					>
						<Icon
							:name="levels[shown - MOOD_MIN] ?? icon"
							class="size-6 transition-colors duration-150"
							:class="
								shown === MOOD_MAX
									? 'text-cream'
									: shown
										? 'text-ink'
										: 'text-muted/50'
							"
						/>
					</span>
				</div>
			</div>
			<!-- Keyboard (arrow keys) and screen readers only: the pill above
			     handles taps and drags -->
			<input
				v-if="!readonly"
				:id="id"
				type="range"
				:min="min"
				:max="MOOD_MAX"
				step="1"
				:value="level"
				:aria-valuetext="levelText(level)"
				aria-orientation="vertical"
				class="sr-only"
				@input="onInput"
			/>
		</div>
	</div>
</template>
