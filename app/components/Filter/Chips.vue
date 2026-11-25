<script setup lang="ts">
// Location and date filters: in NavHeader (filters prop) on Discover, below
// the title on the category pages. Two white pills, location ("Luzern · 10 km") and
// date ("Today"). Each opens a cream panel below the header. The state is
// shared, see useActivityFilter.
// Panels use the native popover API: a tap outside or Esc closes them, and
// only one is open at a time.
// Docs: https://developer.mozilla.org/en-US/docs/Web/API/Popover_API

// noDate: only the location pill (category pages show date chips instead)
const { noDate = false } = defineProps<{ noDate?: boolean }>();

const {
	filter,
	now,
	placeLabel,
	dateLabel,
	pickWhen: setWhen,
} = useActivityFilter();
const { search, nameOf } = usePlaceSearch();

const id = useId();
const placePanel = useTemplateRef("placePanel");
const datePanel = useTemplateRef("datePanel");

const update = (values: Partial<ActivityFilter>) => {
	filter.value = { ...filter.value, ...values };
};

// --- Location ---

const query = ref("");
const results = ref<PlaceResult[]>([]);
const searchError = ref("");

// Searches 300 ms after the last key, from 2 letters on. Only the newest
// answer counts, an older one arriving late is dropped
let timer: ReturnType<typeof setTimeout> | undefined;
let latest = 0;
watch(query, (text) => {
	clearTimeout(timer);
	searchError.value = "";
	if (text.trim().length < 2) {
		results.value = [];
		return;
	}
	timer = setTimeout(async () => {
		const request = ++latest;
		try {
			const found = await search(text.trim());
			if (request === latest) results.value = found;
		} catch {
			if (request === latest) searchError.value = "Search failed. Try again.";
		}
	}, 300);
});
onBeforeUnmount(() => clearTimeout(timer));

const pickPlace = (place: FilterPlace | null) => {
	update({ place });
	query.value = "";
	placePanel.value?.hidePopover();
};

// Radius slider, filters live. From Anywhere it starts at Luzern again
const setRadius = (event: Event) => {
	update({
		radius: Number((event.target as HTMLInputElement).value),
		place: filter.value.place ?? FILTER_DEFAULT_PLACE,
	});
};
// Where the fill ends, 0–100
const radiusPercent = computed(
	() =>
		((filter.value.radius - FILTER_RADIUS_MIN) /
			(FILTER_RADIUS_MAX - FILTER_RADIUS_MIN)) *
		100,
);

// Device location (the browser asks first), named after its town
const locating = ref(false);
const locateError = ref("");
const useMyLocation = () => {
	locateError.value = "";
	if (!("geolocation" in navigator)) {
		locateError.value = "Your browser can't share its location.";
		return;
	}
	locating.value = true;
	navigator.geolocation.getCurrentPosition(
		async ({ coords }) => {
			const point = { lng: coords.longitude, lat: coords.latitude };
			const name = await nameOf(point).catch(() => null);
			locating.value = false;
			pickPlace({ name: name ?? "My location", ...point });
		},
		() => {
			locating.value = false;
			locateError.value = "Location access was denied.";
		},
		{ timeout: 10000 },
	);
};

// --- Date ---

const pickWhen = (when: ActivityWhen | null) => {
	setWhen(when);
	datePanel.value?.hidePopover();
};

// Days before today have no upcoming activities
const today = computed(() => zurichDateKey(now.value));
const pickDay = (event: Event) => {
	const day = (event.target as HTMLInputElement).value;
	if (!day) return;
	update({ when: "day", day });
	datePanel.value?.hidePopover();
};

// --- Pills ---

const pills = computed(() => [
	{
		key: "place",
		icon: "lucide:map-pin",
		label: placeLabel.value,
		name: "Location",
	},
	...(noDate
		? []
		: [
				{
					key: "date",
					icon: "lucide:calendar-days",
					label: dateLabel.value,
					name: "Date",
				},
			]),
]);

// Icons only when the pills with text don't fit the row. An invisible copy
// with text (measure) says how wide they would be, the row how wide it is.
// Docs: https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver
const row = useTemplateRef("row");
const measure = useTemplateRef("measure");
const compact = ref(false);
const check = () => {
	if (!row.value || !measure.value) return;
	compact.value = measure.value.offsetWidth > row.value.clientWidth;
};
let observer: ResizeObserver | undefined;
onMounted(() => {
	observer = new ResizeObserver(check);
	if (row.value) observer.observe(row.value);
	if (measure.value) observer.observe(measure.value);
});
onBeforeUnmount(() => observer?.disconnect());

// Full class strings so Tailwind can find them
const pill =
	"flex h-11 max-w-56 shrink-0 cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-bold text-ink transition-transform duration-300 ease-out hover:scale-105 active:scale-105 focus-visible:outline-2 focus-visible:outline-ink motion-reduce:transition-none";
const iconPill =
	"flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line bg-white text-ink transition-transform duration-300 ease-out hover:scale-105 active:scale-105 focus-visible:outline-2 focus-visible:outline-ink motion-reduce:transition-none";
const panel =
	"fixed inset-x-4 top-20 m-0 max-h-[70dvh] w-auto overflow-y-auto rounded-card bg-cream p-4 text-ink shadow-lg backdrop:bg-transparent";
</script>

<template>
	<!-- Takes the free space in the header row. Too narrow for the text: only
	     the icons (see compact) -->
	<div ref="row" class="relative flex min-w-0 flex-1 gap-2">
		<button
			v-for="item in pills"
			:key="item.key"
			type="button"
			:popovertarget="`${id}-${item.key}`"
			:class="compact ? iconPill : pill"
			:aria-label="`${item.name} filter: ${item.label}`"
			:title="compact ? item.label : undefined"
		>
			<Icon :name="item.icon" class="size-5 shrink-0" aria-hidden="true" />
			<span v-if="!compact" class="truncate">{{ item.label }}</span>
		</button>

		<!-- Invisible copy with text, only to measure its width -->
		<div
			ref="measure"
			class="pointer-events-none invisible absolute top-0 left-0 flex w-max gap-2"
			aria-hidden="true"
		>
			<span v-for="item in pills" :key="item.key" :class="pill">
				<Icon :name="item.icon" class="size-5 shrink-0" />
				<span class="truncate">{{ item.label }}</span>
			</span>
		</div>
	</div>

	<!-- Location panel. No display class on the popover itself: it would show
	     it while closed (the browser hides it with display: none) -->
	<div :id="`${id}-place`" ref="placePanel" popover :class="panel">
		<div class="space-y-4">
			<div class="space-y-2">
				<label :for="`${id}-search`" class="text-sm font-medium">
					Town or village
				</label>
				<input
					:id="`${id}-search`"
					v-model="query"
					type="search"
					autocomplete="off"
					placeholder="e.g. Kriens"
					class="field"
				/>
			</div>

			<p v-if="searchError" class="text-sm text-red-700">{{ searchError }}</p>
			<ul v-else-if="results.length" class="divide-y divide-line">
				<li v-for="place in results" :key="`${place.lng},${place.lat}`">
					<button
						type="button"
						class="group min-h-11 w-full cursor-pointer py-2 text-left"
						@click="pickPlace(place)"
					>
						<span class="block font-bold group-hover:underline">{{
							place.name
						}}</span>
						<span class="block text-sm text-muted">{{ place.detail }}</span>
					</button>
				</li>
			</ul>

			<button
				type="button"
				class="chip hover-grow"
				:disabled="locating"
				@click="useMyLocation"
			>
				<Icon name="lucide:locate-fixed" class="size-4" aria-hidden="true" />
				{{ locating ? "Finding you…" : "Use my location" }}
			</button>
			<p v-if="locateError" class="text-sm text-red-700">{{ locateError }}</p>

			<div class="space-y-3">
				<div class="flex items-baseline justify-between">
					<label :for="`${id}-radius`" class="text-sm font-medium">
						Distance
					</label>
					<span class="text-sm text-muted" aria-hidden="true">
						{{ filter.place ? `${filter.radius} km` : "Anywhere" }}
					</span>
				</div>
				<!-- Drawn track, fill and knob, with the real range input stretched
				     invisibly over it (like MoodFilter), so dragging, tapping and arrow
				     keys work natively. Faded while Anywhere is on; moving it turns
				     the radius back on. touch-pan-y: the panel still scrolls -->
				<div
					class="relative h-11 transition-opacity duration-300 has-focus-visible:rounded-full has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
					:class="!filter.place && 'opacity-40'"
				>
					<span
						class="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-line"
						aria-hidden="true"
					/>
					<span
						class="absolute top-1/2 left-0 h-2 -translate-y-1/2 rounded-full bg-ink"
						:style="{
							width: `calc(${radiusPercent}% - ${radiusPercent * 0.015}rem + 0.75rem)`,
						}"
						aria-hidden="true"
					/>
					<!-- The knob's center moves from 0.75rem to 100% - 0.75rem, so it
					     never sticks out at the ends -->
					<span
						class="absolute top-1/2 size-6 -translate-y-1/2 rounded-full border border-line bg-white shadow-md"
						:style="{
							left: `calc(${radiusPercent}% - ${radiusPercent * 0.015}rem)`,
						}"
						aria-hidden="true"
					/>
					<input
						:id="`${id}-radius`"
						type="range"
						:min="FILTER_RADIUS_MIN"
						:max="FILTER_RADIUS_MAX"
						step="1"
						:value="filter.radius"
						:aria-valuetext="filter.place ? `${filter.radius} km` : 'Anywhere'"
						class="absolute inset-0 size-full cursor-pointer touch-pan-y opacity-0"
						@input="setRadius"
					/>
				</div>
				<button
					type="button"
					:aria-pressed="filter.place === null"
					class="chip hover-grow"
					@click="pickPlace(null)"
				>
					Anywhere
				</button>
			</div>
		</div>
	</div>

	<!-- Date panel -->
	<div v-if="!noDate" :id="`${id}-date`" ref="datePanel" popover :class="panel">
		<div class="space-y-4">
			<div class="flex flex-wrap gap-2">
				<button
					v-for="preset in DATE_PRESETS"
					:key="preset.label"
					type="button"
					:aria-pressed="filter.when === preset.value"
					class="chip hover-grow"
					@click="pickWhen(preset.value)"
				>
					{{ preset.label }}
				</button>
			</div>
			<div class="space-y-2">
				<label :for="`${id}-day`" class="text-sm font-medium">
					Pick a day
				</label>
				<input
					:id="`${id}-day`"
					type="date"
					:min="today"
					:value="filter.when === 'day' ? filter.day : ''"
					class="field"
					:class="filter.when === 'day' && 'border-ink'"
					@change="pickDay"
				/>
			</div>
		</div>
	</div>
</template>
