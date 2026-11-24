<script setup lang="ts">
// One row of the "When" timeline in the activity form: a dot (ring for the
// start, filled for the end), the label, and a date and a time pill.
// The model is wall time "YYYY-MM-DDTHH:mm" (like datetime-local), "" until
// both parts are set. Each pill shows the value in words and has a native
// date / time input laid over it, invisible, so the phone's own picker opens
// Docs: https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/showPicker
defineProps<{ label: string; filled?: boolean; min?: string }>();
const model = defineModel<string>({ required: true });

// The two parts, kept apart while only one is set
const date = ref(model.value.slice(0, 10));
const time = ref(model.value.slice(11, 16));
watch([date, time], () => {
	model.value = date.value && time.value ? `${date.value}T${time.value}` : "";
});
watch(model, (value) => {
	if (!value) return;
	date.value = value.slice(0, 10);
	time.value = value.slice(11, 16);
});

// Desktop browsers open the picker only from their small icon, so a click
// anywhere on the pill opens it. Not supported or not allowed: the input
// still takes the click itself
const openPicker = (event: MouseEvent) => {
	try {
		(event.currentTarget as HTMLInputElement).showPicker();
	} catch {}
};
</script>

<template>
	<div class="flex min-h-12 items-center gap-3">
		<!-- relative: sits over the dashed line between the rows -->
		<span
			class="relative size-4 shrink-0 rounded-full border-3 border-ink"
			:class="filled ? 'bg-ink' : 'bg-cream'"
			aria-hidden="true"
		/>
		<span class="flex-1 text-base text-muted">{{ label }}</span>

		<label
			class="relative grid h-12 place-items-center rounded-small bg-sand px-4 text-base has-focus-visible:outline-2 has-focus-visible:outline-ink"
			:class="date ? 'text-ink' : 'text-muted'"
		>
			{{ date ? formatDayKey(date) : "Date" }}
			<span class="sr-only">{{ label }} date</span>
			<input
				v-model="date"
				type="date"
				:min="min?.slice(0, 10)"
				required
				class="absolute inset-0 cursor-pointer opacity-0"
				@click="openPicker"
			/>
		</label>
		<label
			class="relative grid h-12 place-items-center rounded-small bg-sand px-4 text-base tabular-nums has-focus-visible:outline-2 has-focus-visible:outline-ink"
			:class="time ? 'text-ink' : 'text-muted'"
		>
			{{ time || "Time" }}
			<span class="sr-only">{{ label }} time</span>
			<input
				v-model="time"
				type="time"
				required
				class="absolute inset-0 cursor-pointer opacity-0"
				@click="openPicker"
			/>
		</label>
		<slot />
	</div>
</template>
