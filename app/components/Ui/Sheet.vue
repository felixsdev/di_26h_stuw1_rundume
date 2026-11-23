<script setup lang="ts">
// Bottom sheet that slides up from behind the bottom nav. Closed, only its
// handle peeks out above the nav (--sheet-peek in main.css). Drag the handle
// up or down, flick it, or tap it (Enter/Space too) to open and close.
//
//   <UiSheet v-model:open="open" title="Filter">…</UiSheet>
//
// meta: short text next to the title, e.g. how many filters are on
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

// Pull further than this (px) and it's a drag, not a tap
const DRAG_THRESHOLD = 4;
// Release faster than this (px/ms) and the sheet follows the flick direction
const FLICK_SPEED = 0.5;

let start: { y: number; offset: number; max: number } | null = null;
let last = { y: 0, time: 0, speed: 0 };
// A drag ends with a click on the handle, which must not toggle again
let skipClick = false;

const onPointerDown = (event: PointerEvent) => {
	if (event.button !== 0 || !sheet.value || !handle.value || !peek.value)
		return;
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
		// Flick: follow its direction. Slow: snap to the closer end
		open.value =
			Math.abs(last.speed) > FLICK_SPEED
				? last.speed < 0
				: drag.value < start.max / 2;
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

// How far open, 0 (closed) to 1 (open). Closed, the title and content are
// hidden and fade in while pulling up, so nothing shows through the glass nav
const shown = computed(() => {
	if (drag.value !== null && start) return 1 - drag.value / start.max;
	return open.value ? 1 : 0;
});
const fade = computed(() => ({
	opacity: shown.value,
	transition: drag.value === null ? "opacity 300ms" : "none",
}));

// How far the sheet is pushed down from its open position
const offset = computed(() => {
	if (drag.value !== null) return `${drag.value}px`;
	return open.value ? "0px" : "calc(100% - var(--sheet-peek))";
});

// The part pushed behind the nav is cut off, so the map shows through the
// glass nav while closed. Opening, the cream grows down to the screen edge
// (the after: strip below the sheet). -2rem on top keeps the shadow
const sheetStyle = computed(() => ({
	transform: `translateY(${offset.value})`,
	clipPath: `inset(-2rem 0 calc(${offset.value} - var(--nav-height) * ${shown.value}) 0)`,
}));
</script>

<template>
	<!-- after: cream below the sheet down to the screen edge, behind the
	     floating nav, so no page shows through there when it's open.
	     z-5: above the map and the page, below the bottom nav (z-10) it slides
	     out from. Taller content scrolls inside -->
	<section
		ref="sheet"
		class="fixed inset-x-0 bottom-(--nav-height) z-5 flex max-h-[80dvh] flex-col rounded-t-card bg-cream text-brown shadow-[0_-4px_16px_rgb(0_0_0/0.08)] after:absolute after:inset-x-0 after:top-full after:h-(--nav-height) after:bg-cream"
		:class="drag === null && 'transition-[transform,clip-path] duration-300'"
		:style="sheetStyle"
		@keydown.esc="open = false"
	>
		<!-- touch-none: the browser leaves the drag to us instead of scrolling -->
		<button
			ref="handle"
			type="button"
			class="flex shrink-0 cursor-grab touch-none flex-col items-center px-4 pb-4 select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brown active:cursor-grabbing"
			:aria-expanded="open"
			:aria-controls="contentId"
			@pointerdown="onPointerDown"
			@pointermove="onPointerMove"
			@pointerup="onPointerUp"
			@pointercancel="onPointerUp"
			@click="onClick"
		>
			<span
				ref="peek"
				class="flex h-(--sheet-peek) items-center"
				aria-hidden="true"
			>
				<span class="h-1.5 w-12 rounded-full bg-gray-50 shadow" />
			</span>
			<span class="flex items-baseline gap-2" :style="fade">
				<span class="text-base font-semibold">{{ title }}</span>
				<span v-if="meta" class="text-sm opacity-70">{{ meta }}</span>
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
