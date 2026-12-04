<script setup lang="ts">
// Date wheel like iOS birthdays ("YYYY-MM-DD"): <UiWheel> with day, month
// and year. The days follow the month (no 31 Feb); a date past min/max is
// moved back inside.
// Usage: <UiDateWheel v-model="birthDate" min="1900-01-01" :max="latestBirthDate()" />
const props = defineProps<{ min: string; max: string }>();
const model = defineModel<string>({ required: true });

const pad = (n: number) => String(n).padStart(2, "0");
// Short month names in the app's language ("Dez." / "Dec")
const { t, localeProperties } = useI18n();
const months = computed(() => {
	const format = new Intl.DateTimeFormat(localeProperties.value.language, {
		month: "short",
		timeZone: "UTC",
	});
	return Array.from({ length: 12 }, (_, i) =>
		format.format(Date.UTC(2000, i, 1)),
	);
});
const firstYear = computed(() => Number(props.min.slice(0, 4)));
const years = computed(() =>
	Array.from(
		{ length: Number(props.max.slice(0, 4)) - firstYear.value + 1 },
		(_, i) => String(firstYear.value + i),
	),
);
const daysIn = (year: number, month: number) =>
	new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

const parts = computed(() => {
	const [y = firstYear.value, m = 1, d = 1] = model.value
		.split("-")
		.map(Number);
	return { y, m: m - 1, d };
});

const columns = computed(() => [
	{
		label: t("ui.day"),
		values: Array.from(
			{ length: daysIn(parts.value.y, parts.value.m) },
			(_, i) => String(i + 1),
		),
	},
	{ label: t("ui.month"), values: months.value },
	{ label: t("ui.year"), values: years.value },
]);

const indexes = computed({
	get: () => [
		parts.value.d - 1,
		parts.value.m,
		parts.value.y - firstYear.value,
	],
	set: ([d = 0, m = 0, y = 0]) => {
		const year = firstYear.value + y;
		const day = Math.min(d + 1, daysIn(year, m));
		const key = `${year}-${pad(m + 1)}-${pad(day)}`;
		model.value =
			key < props.min ? props.min : key > props.max ? props.max : key;
	},
});
</script>

<template>
	<UiWheel v-model="indexes" :columns="columns" widths="1fr 1.4fr 1.4fr" />
</template>
