<script setup lang="ts">
// Bottom sheet that slides up from behind the bottom nav. Closed, only its
// handle peeks out above the nav (--sheet-peek in main.css). Drag the handle
// up or down, flick it, or tap it (Enter/Space too) to open and close.
// Open, a tap outside it or Escape closes it too.
//
//   <UiSheet v-model:open="open" title="Filter">…</UiSheet>
//
// meta: short text below the title, e.g. how many filters are on
defineProps<{ title: string; meta?: string }>();
const open = defineModel<boolean>("open", { default: false });

const sheet = useTemplateRef("sheet");
const handle = useTemplateRef("handle");
// The pill's row at the top of the handle, the part that peeks out when closed
const peek = useTemplateRef("peek");
const contentId = useId();

// Distance from the open position in px while dragging, null otherwise.
// Not dragging, CSS places the sheet, so the closed state is right on SSR too
const drag = ref<number | null>(null);

// Pull further than this (px) and it's a drag, not a tap. A finger wobbles a
// few px during a tap, so not too small
const DRAG_THRESHOLD = 10;
// Release faster than this (px/ms) and the sheet follows the flick direction
const FLICK_SPEED = 0.3;
// Slow drag: past this share of the way, the sheet switches open/closed
const SWITCH_AT = 0.25;

let start: { y: number; offset: number; max: number } | null = null;
let last = { y: 0, time: 0, speed: 0 };
// A drag ends with a click on the handle, which must not toggle again
let skipClick = false;

const onPointerDown = (event: PointerEvent) => {
	if (event.button !== 0 || !sheet.value || !handle.value || !peek.value)
		return;
	// A drag whose click never came (released off the handle) must not
	// swallow this tap
	skipClick = false;
	// Closed, the sheet sits this far down: all of it but the peek
	const max = sheet.value.offsetHeight - peek.value.offsetHeight;
	start = { y: event.clientY, offset: open.value ? 0 : max, max };
	last = { y: event.clientY, time: event.timeStamp, speed: 0 };
	// Keeps the moves coming when the finger leaves the handle
	handle.value.setPointerCapture(event.pointerId);
};

const onPointerMove = (event: PointerEvent) => {
	if (!start) return;
	const dy = event.clientY - start.y;
	if (drag.value === null && Math.abs(dy) < DRAG_THRESHOLD) return;
	drag.value = Math.min(Math.max(start.offset + dy, 0), start.max);
	const time = event.timeStamp - last.time;
	if (time > 0)
		last = {
			y: event.clientY,
			time: event.timeStamp,
			speed: (event.clientY - last.y) / time,
		};
};

const onPointerUp = () => {
	if (start && drag.value !== null) {
		// Flick: follow its direction. Slow: switch once pulled SWITCH_AT of
		// the way, else go back
		const moved = Math.abs(drag.value - start.offset) / start.max;
		open.value =
			Math.abs(last.speed) > FLICK_SPEED
				? last.speed < 0
				: moved > SWITCH_AT
					? !open.value
					: open.value;
		skipClick = true;
	}
	start = null;
	drag.value = null;
};

const onClick = () => {
	if (skipClick) {
		skipClick = false;
		return;
	}
	open.value = !open.value;
};

// Open, a tap anywhere outside the sheet (map, header, nav) closes it.
// Capture phase, so it still fires when the map handles the event itself
const onOutside = (event: PointerEvent) => {
	if (!open.value || !sheet.value) return;
	if (!sheet.value.contains(event.target as Node)) open.value = false;
};
onMounted(() => document.addEventListener("pointerdown", onOutside, true));
onUnmounted(() => document.removeEventListener("pointerdown", onOutside, true));

// How far open, 0 (closed) to 1 (open). Closed, the title and content are
// hidden and fade in while pulling up, so the peek stays a clean edge
const shown = computed(() => {
	if (drag.value !== null && start) return 1 - drag.value / start.max;
	return open.value ? 1 : 0;
});
const fade = computed(() => ({
	opacity: shown.value,
	transition: drag.value === null ? "opacity 300ms" : "none",
}));

const transform = computed(() => {
	if (drag.value !== null) return `translateY(${drag.value}px)`;
	return open.value
		? "translateY(0)"
		: "translateY(calc(100% - var(--sheet-peek)))";
});
</script>

<template>
	<!-- z-5: above the map and the page, below the bottom nav (z-10) it slides
	     out from. Taller content scrolls inside.
	     Desktop: as wide as the page's column (with its px-4), centered right
	     of the nav rail (left and right set, so mx-auto centers it) -->
	<section
		ref="sheet"
		class="fixed inset-x-0 bottom-(--nav-height) z-5 flex max-h-[80dvh] flex-col bg-cream text-ink drop-shadow-sheet lg:left-(--side-width) lg:mx-auto lg:max-w-[calc(var(--column)+2rem)]"
		:class="
			drag === null &&
			'transition-transform duration-300 motion-reduce:transition-none'
		"
		:style="{ transform }"
		@keydown.esc="open = false"
	>
		<!-- Sketch look: the top edge is a slightly wavy line with rounded
		     corners (svg in the handle, so it drags too), the shadow follows
		     it (drop-shadow).
		     touch-none: the browser leaves the drag to us instead of scrolling -->
		<button
			ref="handle"
			type="button"
			class="flex shrink-0 cursor-grab touch-none flex-col items-center px-4 pb-4 select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink active:cursor-grabbing"
			:aria-expanded="open"
			:aria-controls="contentId"
			@pointerdown="onPointerDown"
			@pointermove="onPointerMove"
			@pointerup="onPointerUp"
			@pointercancel="onPointerUp"
			@click="onClick"
		>
			<svg
				viewBox="0 0 400 10"
				preserveAspectRatio="none"
				class="absolute inset-x-0 bottom-full -mb-px h-2.5 w-full fill-cream"
				aria-hidden="true"
			>
				<path
					d="M0 10C0 5 5 2 16 1.8C70 0.6 120 3.2 180 2.2S280 0.4 330 2 380 1 388 1.4C397 2.2 400 6 400 10Z"
				/>
			</svg>
			<span
				ref="peek"
				class="flex h-(--sheet-peek) items-center"
				aria-hidden="true"
			>
				<!-- The lever: a short ink bar, a bit wobbly like drawn by hand -->
				<svg viewBox="0 0 48 8" class="-mt-2 h-2 w-12 fill-none stroke-ink">
					<path
						d="M3 4.5C12 3 20 5 28 3.8S40 3.2 45 4.2"
						stroke-width="5"
						stroke-linecap="round"
					/>
				</svg>
			</span>
			<span class="flex flex-col items-center gap-1" :style="fade">
				<span class="type-section">{{ title }}</span>
				<span v-if="meta" class="text-sm text-muted">{{ meta }}</span>
			</span>
		</button>
		<!-- inert while closed: it's behind the nav, so no focus or taps there -->
		<div
			:id="contentId"
			class="space-y-4 overflow-y-auto px-4 pb-10"
			:style="fade"
			:inert="!open"
		>
			<slot />
		</div>
	</section>
</template>
