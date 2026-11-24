<script setup lang="ts" generic="T extends string">
// Segmented tabs, styled like chips: a white pill track with a line border,
// the chosen tab cream on an ink pill that slides between them. Arrow keys
// move between tabs. The content goes in the default slot (the tab panel).
//
//   <UiTabs v-model="tab" label="Activities" :tabs="[
//     { value: "upcoming", label: "Upcoming" },
//     { value: "past", label: "Past" },
//   ]">…</UiTabs>
const props = defineProps<{
	label: string;
	tabs: { value: T; label: string }[];
}>();
const model = defineModel<T>({ required: true });

const id = useId();
const active = computed(() =>
	Math.max(
		props.tabs.findIndex((tab) => tab.value === model.value),
		0,
	),
);

const buttons = ref<HTMLButtonElement[]>([]);
const onKey = (event: KeyboardEvent) => {
	const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
	if (!step) return;
	event.preventDefault();
	const index = (active.value + step + props.tabs.length) % props.tabs.length;
	model.value = props.tabs[index]!.value;
	buttons.value[index]?.focus();
};
</script>

<template>
	<div class="space-y-4">
		<div
			role="tablist"
			:aria-label="label"
			class="relative grid auto-cols-fr grid-flow-col rounded-full border border-line bg-white p-1"
			@keydown="onKey"
		>
			<!-- Ink pill: one tab wide (minus the p-1 padding), moved one tab
			     width (100% of itself) per step -->
			<span
				class="absolute inset-y-1 left-1 rounded-full bg-ink transition-[translate] duration-300 ease-out motion-reduce:transition-none"
				:style="{
					width: `calc((100% - 0.5rem) / ${tabs.length})`,
					translate: `${active * 100}% 0`,
				}"
				aria-hidden="true"
			/>
			<button
				v-for="(tab, index) in tabs"
				:id="`${id}-tab-${index}`"
				:key="tab.value"
				ref="buttons"
				type="button"
				role="tab"
				:aria-selected="index === active"
				:aria-controls="`${id}-panel`"
				:tabindex="index === active ? 0 : -1"
				class="relative h-11 cursor-pointer rounded-full text-sm font-bold transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-ink"
				:class="index === active ? 'text-cream' : 'text-ink'"
				@click="model = tab.value"
			>
				{{ tab.label }}
			</button>
		</div>
		<div
			:id="`${id}-panel`"
			role="tabpanel"
			:aria-labelledby="`${id}-tab-${active}`"
		>
			<slot />
		</div>
	</div>
</template>
