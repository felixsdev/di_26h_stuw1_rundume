<script setup lang="ts">
// Time wheel like the iOS Calendar ("HH:mm"): <UiWheel> with hours 00–23
// and minutes in 5 minute steps
// Usage: <UiTimeWheel v-model="time" />
const model = defineModel<string>({ required: true });

const pad = (n: number) => String(n).padStart(2, "0");
const { t } = useI18n();
const columns = computed(() => [
	{ label: t("ui.hour"), values: Array.from({ length: 24 }, (_, i) => pad(i)) },
	{
		label: t("ui.minute"),
		values: Array.from({ length: 12 }, (_, i) => pad(i * 5)),
	},
]);

// Minutes rounded to the 5 minute step
const indexes = computed({
	get: () => {
		const [h = 0, m = 0] = model.value.split(":").map(Number);
		return [h, Math.min(Math.round(m / 5), 11)];
	},
	set: ([h = 0, m = 0]) => {
		model.value = `${columns.value[0]!.values[h]}:${columns.value[1]!.values[m]}`;
	},
});
</script>

<template>
	<UiWheel v-model="indexes" :columns="columns" />
</template>
