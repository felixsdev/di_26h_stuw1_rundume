// Springy rows while the page scrolls, like the bubbles in iMessage and
// WhatsApp: the rows near the finger move with it, the ones further away
// trail a little behind (spread apart or bunch up) and spring back into
// place when the scrolling stops. Used by ChatMessages for its <li> rows.
// Only transform, so the layout never changes; only rows near the screen
// move. Off with prefers-reduced-motion. A jump (scrollTo the newest message)
// doesn't count as scrolling.
// Usage: useSpringyScroll(() => root.value?.querySelectorAll(":scope > ol > li"))

// How much of a scroll step the row furthest from the finger lags behind
const LAG = 0.35;
// Never further off than this (px)
const MAX_OFFSET = 32;
// A step bigger than this (px) is a jump, not a scroll
const JUMP = 300;
// The spring back: a bit bouncy, like the mood pills
const STIFFNESS = 260;
const DAMPING = 0.72;
// Rows this far outside the screen (px) still move, so none pops in
const MARGIN = 120;

type Spring = { offset: number; speed: number };

export const useSpringyScroll = (
	rows: () => NodeListOf<HTMLElement> | HTMLElement[] | undefined,
) => {
	if (import.meta.server) return;

	const springs = new WeakMap<HTMLElement, Spring>();
	let lastY = 0;
	let pending = 0;
	// Where the finger (or mouse) is, in px from the top of the screen
	let anchor = 0;
	let frameId = 0;
	let lastTime = 0;

	const frame = (now: number) => {
		const dt = Math.min(0.032, Math.max(0.001, (now - lastTime) / 1000));
		lastTime = now;
		const step = Math.abs(pending) < JUMP ? pending : 0;
		pending = 0;
		const height = window.innerHeight;
		const list = Array.from(rows() ?? []);

		// Read all positions first, then write: one layout read per frame
		const rects = list.map((row) => row.getBoundingClientRect());
		let active = false;
		list.forEach((row, i) => {
			const state = springs.get(row) ?? { offset: 0, speed: 0 };
			const rect = rects[i]!;
			const near = rect.bottom > -MARGIN && rect.top < height + MARGIN;
			if (!near) {
				if (springs.has(row)) {
					row.style.transform = "";
					springs.delete(row);
				}
				return;
			}
			// Its place without the offset, and how far it is from the finger
			const center = (rect.top + rect.bottom) / 2 - state.offset;
			const distance = Math.min(1, Math.abs(center - anchor) / height);
			state.offset = Math.max(
				-MAX_OFFSET,
				Math.min(MAX_OFFSET, state.offset + step * LAG * distance),
			);
			[state.offset, state.speed] = spring(
				state.offset,
				state.speed,
				0,
				STIFFNESS,
				DAMPING,
				dt,
			);
			if (Math.abs(state.offset) < 0.05 && Math.abs(state.speed) < 0.5) {
				row.style.transform = "";
				springs.delete(row);
				return;
			}
			springs.set(row, state);
			row.style.transform = `translate3d(0, ${state.offset.toFixed(2)}px, 0)`;
			active = true;
		});
		frameId = active ? requestAnimationFrame(frame) : 0;
	};

	const onScroll = () => {
		pending += window.scrollY - lastY;
		lastY = window.scrollY;
		if (frameId) return;
		lastTime = performance.now();
		frameId = requestAnimationFrame(frame);
	};
	const onPointer = (event: PointerEvent) => {
		if (event.isPrimary) anchor = event.clientY;
	};
	// A scrolling finger sends no more pointer moves (the browser took over)
	const onTouch = (event: TouchEvent) => {
		const touch = event.touches[0];
		if (touch) anchor = touch.clientY;
	};

	const options = { passive: true };
	onMounted(() => {
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		lastY = window.scrollY;
		anchor = window.innerHeight / 2;
		window.addEventListener("scroll", onScroll, options);
		window.addEventListener("pointerdown", onPointer, options);
		window.addEventListener("pointermove", onPointer, options);
		window.addEventListener("touchmove", onTouch, options);
	});
	onBeforeUnmount(() => {
		if (frameId) cancelAnimationFrame(frameId);
		window.removeEventListener("scroll", onScroll);
		window.removeEventListener("pointerdown", onPointer);
		window.removeEventListener("pointermove", onPointer);
		window.removeEventListener("touchmove", onTouch);
	});
};
