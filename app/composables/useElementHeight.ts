// Height of an element in px, kept up to date while it grows or shrinks (an
// alert shows, a textarea gets taller). null until mounted (and on the
// server), so the caller can fall back to a fixed size there.
// Used by fixed bars (UiActionBar fixed, ChatComposer) to size the spacer
// that keeps the end of the page from hiding behind them.
// Docs: https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver
export const useElementHeight = (
	target: Readonly<Ref<HTMLElement | null | undefined>>,
) => {
	const height = ref<number | null>(null);
	let observer: ResizeObserver | undefined;
	onMounted(() => {
		if (!target.value) return;
		observer = new ResizeObserver(() => {
			// offsetHeight includes padding (the safe-area inset)
			height.value = target.value?.offsetHeight ?? null;
		});
		observer.observe(target.value);
	});
	onBeforeUnmount(() => observer?.disconnect());
	return height;
};
