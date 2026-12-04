<script setup lang="ts">
// Month calendar to pick one day ("YYYY-MM-DD", "" = none). Weeks start on
// Monday. ‹ › switch the month, a tap on the month name lists the years
// (quick for birth dates). Days outside min/max are muted and can't be picked.
// rangeStart/rangeEnd: a span of days shaded sand (a multi-day activity).
// onPaper: on a paper card the paper parts (arrows, today, years) are cream
// Emits "pick" after a tap on a day, so a popup can close.
// Usage: <UiCalendar v-model="day" :min="today" @pick="open = false" />
// Dates in the app's language
const { formatDayKey } = useDates();
const props = defineProps<{
	min?: string;
	max?: string;
	rangeStart?: string;
	rangeEnd?: string;
	onPaper?: boolean;
}>();
const model = defineModel<string>({ required: true });
const emit = defineEmits<{ pick: [day: string] }>();

const pad = (n: number) => String(n).padStart(2, "0");
const keyOf = (year: number, month: number, day: number) =>
	`${year}-${pad(month + 1)}-${pad(day)}`;

// Today in ACTIVITY_TIMEZONE, set after mounting so the server-rendered
// page doesn't differ from the browser's
const today = ref("");
onMounted(() => {
	today.value = zurichDateKey(new Date().toISOString());
});

// The month on screen. Starts at the value, else today kept within min/max
const startKey = () => {
	if (model.value) return model.value;
	const now = zurichDateKey(new Date().toISOString());
	if (props.min && now < props.min) return props.min;
	if (props.max && now > props.max) return props.max;
	return now;
};
const view = ref({ year: 0, month: 0 });
const showKey = (key: string) => {
	view.value = {
		year: Number(key.slice(0, 4)),
		month: Number(key.slice(5, 7)) - 1,
	};
};
showKey(startKey());
watch(model, (key) => key && showKey(key));

// "December 2026" / "Dezember 2026" (UTC: only the date matters, no time
// zone), in the app's language
const { t, localeProperties } = useI18n();
const monthName = computed(() =>
	new Intl.DateTimeFormat(localeProperties.value.language, {
		month: "long",
		year: "numeric",
		timeZone: "UTC",
	}).format(Date.UTC(view.value.year, view.value.month, 1)),
);

// Two letters each, Monday first
const weekdays = computed(() => t("dates.weekdays").split(", "));

// Blank cells before the 1st (Monday first), then the days
const cells = computed(() => {
	const { year, month } = view.value;
	const lead = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
	const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
	return [
		...Array.from({ length: lead }, () => null),
		...Array.from({ length: count }, (_, i) => {
			const key = keyOf(year, month, i + 1);
			return {
				key,
				day: i + 1,
				disabled:
					(!!props.min && key < props.min) || (!!props.max && key > props.max),
				inRange:
					!!props.rangeStart &&
					!!props.rangeEnd &&
					props.rangeStart < props.rangeEnd &&
					key >= props.rangeStart &&
					key <= props.rangeEnd,
			};
		}),
	];
});

const shiftMonth = (by: number) => {
	const date = new Date(Date.UTC(view.value.year, view.value.month + by, 1));
	view.value = { year: date.getUTCFullYear(), month: date.getUTCMonth() };
};
// No paging past min or max
const canPrev = computed(
	() => !props.min || keyOf(view.value.year, view.value.month, 1) > props.min,
);
const canNext = computed(() => {
	if (!props.max) return true;
	const next = new Date(Date.UTC(view.value.year, view.value.month + 1, 1));
	return next.toISOString().slice(0, 10) <= props.max;
});

const pick = (key: string) => {
	model.value = key;
	emit("pick", key);
};

// --- Years ---

const pickingYear = ref(false);
const years = computed(() => {
	const now = new Date().getFullYear();
	const from = props.min ? Number(props.min.slice(0, 4)) : now - 100;
	const to = props.max ? Number(props.max.slice(0, 4)) : now + 10;
	return Array.from({ length: to - from + 1 }, (_, i) => to - i);
});
const yearList = useTemplateRef("yearList");
watch(pickingYear, async (open) => {
	if (!open) return;
	await nextTick();
	yearList.value
		?.querySelector("[aria-pressed='true']")
		?.scrollIntoView({ block: "center" });
});
const pickYear = (year: number) => {
	view.value = { ...view.value, year };
	pickingYear.value = false;
};

const surface = computed(() => (props.onPaper ? "bg-cream" : "bg-paper"));
const arrow =
	"grid size-11 shrink-0 hover-grow place-items-center rounded-pill text-ink focus-visible:outline-2 focus-visible:outline-ink disabled:cursor-default disabled:bg-sand disabled:text-muted";
</script>

<template>
	<div class="space-y-3">
		<div class="flex items-center justify-between gap-2">
			<button
				type="button"
				:class="[arrow, surface]"
				:aria-label="$t('ui.previousMonth')"
				:disabled="!canPrev || pickingYear"
				@click="shiftMonth(-1)"
			>
				<Icon
					name="nav:chevron-right"
					class="size-5 rotate-180"
					aria-hidden="true"
				/>
			</button>
			<button
				type="button"
				class="flex h-11 hover-grow cursor-pointer items-center gap-1 rounded-pill px-3 text-base font-bold focus-visible:outline-2 focus-visible:outline-ink"
				:aria-expanded="pickingYear"
				@click="pickingYear = !pickingYear"
			>
				<span aria-live="polite">{{ monthName }}</span>
				<Icon
					name="nav:chevron-down"
					class="size-4 transition-transform duration-300"
					:class="pickingYear && 'rotate-180'"
					aria-hidden="true"
				/>
			</button>
			<button
				type="button"
				:class="[arrow, surface]"
				:aria-label="$t('ui.nextMonth')"
				:disabled="!canNext || pickingYear"
				@click="shiftMonth(1)"
			>
				<Icon name="nav:chevron-right" class="size-5" aria-hidden="true" />
			</button>
		</div>

		<!-- Years: as tall as the day grid, scrolls -->
		<div
			v-if="pickingYear"
			ref="yearList"
			class="grid h-80 grid-cols-4 content-start gap-2 overflow-y-auto"
		>
			<button
				v-for="year in years"
				:key="year"
				type="button"
				class="chip hover-grow"
				:class="onPaper && 'not-aria-pressed:bg-cream'"
				:aria-pressed="year === view.year"
				@click="pickYear(year)"
			>
				{{ year }}
			</button>
		</div>

		<div v-else class="grid grid-cols-7 justify-items-center gap-y-1">
			<span
				v-for="weekday in weekdays"
				:key="weekday"
				class="grid h-8 place-items-center type-label"
				aria-hidden="true"
			>
				{{ weekday }}
			</span>
			<template v-for="(cell, i) in cells" :key="cell?.key ?? `blank-${i}`">
				<span v-if="!cell" />
				<button
					v-else
					type="button"
					class="grid size-11 hover-grow cursor-pointer place-items-center rounded-pill text-base tabular-nums focus-visible:outline-2 focus-visible:outline-ink disabled:cursor-default disabled:text-muted aria-pressed:bg-ink aria-pressed:font-bold aria-pressed:text-cream"
					:class="[
						cell.key === today && 'font-bold',
						cell.key !== model &&
							(cell.inRange ? 'bg-sand' : cell.key === today && surface),
					]"
					:aria-pressed="cell.key === model"
					:aria-current="cell.key === today ? 'date' : undefined"
					:aria-label="formatDayKey(cell.key, true)"
					:disabled="cell.disabled"
					@click="pick(cell.key)"
				>
					{{ cell.day }}
				</button>
			</template>
		</div>
	</div>
</template>
