// Makes every press visible, also a quick tap. The press utilities in
// main.css (hover-grow, press, …) shrink on :active or data-pressed. :active
// only lasts as long as the finger is down, often shorter than the shrink, so
// a tap barely showed. This sets data-pressed on pointerdown and keeps it for
// at least MIN_PRESS ms, then the element springs back.
// A finger that starts scrolling (pointercancel, or moved past MOVE_LIMIT)
// lets go right away, so scrolling a list doesn't flash presses.
// Also ticks (haptic.ts) when a toggle is clicked: chips (aria-pressed),
// tabs, radios, checkboxes and anything with data-haptic (bottom nav,
// UiStepper). Only real clicks.
// Docs: https://nuxt.com/docs/4.x/guide/directory-structure/app/plugins

// The elements that show a press: the utilities, and a group whose visible
// part is a child-grow (bottom nav)
const PRESSABLE =
	".hover-grow, .hover-grow-card, .press, .press-card, .group:has(.child-grow)";
const MIN_PRESS = 120;
const TOGGLE =
	"[aria-pressed], [role='tab'], [role='radio'], [role='switch'], input[type='radio'], input[type='checkbox'], [data-haptic]";
const MOVE_LIMIT = 10;

export default defineNuxtPlugin(() => {
	let current: {
		element: HTMLElement;
		time: number;
		x: number;
		y: number;
	} | null = null;
	// A finished press still showing its last moment
	let ending: {
		element: HTMLElement;
		timer: ReturnType<typeof setTimeout>;
	} | null = null;

	const clear = (element: HTMLElement) => delete element.dataset.pressed;

	const finishEnding = () => {
		if (!ending) return;
		clearTimeout(ending.timer);
		clear(ending.element);
		ending = null;
	};

	// wait: keep the press until it showed MIN_PRESS ms (a tap). Else at once
	const end = (wait: boolean) => {
		if (!current) return;
		const { element, time } = current;
		current = null;
		const left = wait ? MIN_PRESS - (performance.now() - time) : 0;
		if (left <= 0) {
			clear(element);
			return;
		}
		const timer = setTimeout(() => {
			clear(element);
			ending = null;
		}, left);
		ending = { element, timer };
	};

	const options = { capture: true, passive: true };

	document.addEventListener(
		"pointerdown",
		(event) => {
			if (!event.isPrimary || event.button !== 0) return;
			end(false);
			finishEnding();
			const element = (event.target as Element | null)?.closest?.(PRESSABLE);
			if (!(element instanceof HTMLElement)) return;
			element.dataset.pressed = "";
			current = {
				element,
				time: performance.now(),
				x: event.clientX,
				y: event.clientY,
			};
		},
		options,
	);
	document.addEventListener(
		"pointermove",
		(event) => {
			if (!current || !event.isPrimary) return;
			const moved = Math.hypot(
				event.clientX - current.x,
				event.clientY - current.y,
			);
			if (moved > MOVE_LIMIT) end(false);
		},
		options,
	);
	document.addEventListener("pointerup", () => end(true), options);
	document.addEventListener("pointercancel", () => end(false), options);

	document.addEventListener(
		"click",
		(event) => {
			if (!event.isTrusted) return;
			const toggle = (event.target as Element | null)?.closest?.(TOGGLE);
			if (toggle && !toggle.matches(":disabled")) haptic();
		},
		options,
	);
});
