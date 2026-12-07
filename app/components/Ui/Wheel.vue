<script setup lang="ts">
// Picker wheel like on iOS: columns of rows that scroll and snap. The row in
// the middle band is the value (one index per column); it's saved once the
// scrolling stops. A tap on a row scrolls it into the band. Every row that
// passes the band ticks (haptic.ts), like a real wheel.
// Used by <UiTimeWheel> (hour, minute) and <UiDateWheel> (day, month, year).
// widths: the columns' grid widths, e.g. "1fr 2fr 1.4fr" (default equal)
// Docs: https://developer.mozilla.org/en-US/docs/Web/CSS/scroll-snap-type
// Usage: <UiWheel v-model="[3, 0]" :columns="[{ label: 'Hour', values: hours }, …]" />
const props = defineProps<{
	columns: { label: string; values: string[] }[];
	widths?: string;
}>();
const model = defineModel<number[]>({ required: true });

const ROW = 44; // px, h-11

// What's in the band while scrolling, so the bold row follows the finger
const live = ref([...model.value]);

const lists = ref<(HTMLElement | null)[]>([]);
// Rolls smoothly, except with reduced motion: then it jumps
const roll = (smooth: boolean): ScrollBehavior =>
	smooth && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
		? "smooth"
		: "instant";
const scrollTo = (smooth: boolean) => {
	model.value.forEach((index, column) =>
		lists.value[column]?.scrollTo({
			top: index * ROW,
			behavior: roll(smooth),
		}),
	);
};
onMounted(() => scrollTo(false));
// Set from outside (the start moved the end along, a day clamped to the
// month): roll there
watch(model, (next) => {
	if (next.some((index, column) => index !== live.value[column])) {
		live.value = [...next];
		scrollTo(true);
	}
});

let timer: ReturnType<typeof setTimeout> | undefined;
const save = () => {
	timer = undefined;
	if (live.value.some((index, column) => index !== model.value[column]))
		model.value = [...live.value];
};
const onScroll = (column: number) => {
	const list = lists.value[column];
	if (!list) return;
	const max = props.columns[column]!.values.length - 1;
	const index = Math.min(Math.max(Math.round(list.scrollTop / ROW), 0), max);
	if (index !== live.value[column]) {
		live.value[column] = index;
		haptic();
	}
	// No scrollend in every Safari yet: save after a short pause instead
	clearTimeout(timer);
	timer = setTimeout(save, 150);
};
// Closed mid-scroll (Done right after a flick): keep what's in the band
onBeforeUnmount(() => {
	if (!timer) return;
	clearTimeout(timer);
	save();
});

const pick = (column: number, index: number) => {
	lists.value[column]?.scrollTo({ top: index * ROW, behavior: roll(true) });
};
</script>

<template>
	<!-- Five rows tall, the band in the middle one -->
	<div
		class="relative grid h-55 gap-2"
		:style="{
			gridTemplateColumns: widths ?? `repeat(${columns.length}, 1fr)`,
		}"
	>
		<div
			class="pointer-events-none absolute inset-x-0 top-22 h-11 rounded-pill bg-cream"
			aria-hidden="true"
		/>
		<div
			v-for="(column, c) in columns"
			:key="column.label"
			:ref="(el) => (lists[c] = el as HTMLElement | null)"
			class="relative snap-y snap-mandatory scrollbar-none overflow-y-scroll overscroll-contain py-22"
			role="listbox"
			:aria-label="column.label"
			@scroll.passive="onScroll(c)"
		>
			<button
				v-for="(value, index) in column.values"
				:key="value"
				type="button"
				role="option"
				:aria-selected="index === live[c]"
				class="block h-11 w-full cursor-pointer snap-center text-lead tabular-nums transition-colors duration-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
				:class="index === live[c] ? 'font-bold text-ink' : 'text-muted'"
				@click="pick(c, index)"
			>
				{{ value }}
			</button>
		</div>
	</div>
</template>
