<script setup lang="ts">
// Header filters, shown in NavHeader (filters prop) on Discover, /categories
// and the category pages: two glass pills, location ("Luzern · 10 km") and
// date ("Today"). Each opens a cream panel below the header. The state is
// shared, see useActivityFilter.
// Panels use the native popover API: a tap outside or Esc closes them, and
// only one is open at a time.
// Docs: https://developer.mozilla.org/en-US/docs/Web/API/Popover_API
const { filter, now, placeLabel, dateLabel } = useActivityFilter();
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

const PRESETS: { value: ActivityWhen | null; label: string }[] = [
	{ value: null, label: "Any date" },
	{ value: "today", label: "Today" },
	{ value: "tomorrow", label: "Tomorrow" },
	{ value: "weekend", label: "This weekend" },
	{ value: "week", label: "This week" },
];

const pickWhen = (when: ActivityWhen | null) => {
	update({ when, day: null });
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

// Full class strings so Tailwind can find them
const pill =
	"flex h-10 max-w-56 shrink-0 cursor-pointer items-center gap-2 rounded-full glass px-4 text-sm font-semibold text-brown transition-transform duration-300 ease-out active:scale-105 focus-visible:outline-2 focus-visible:outline-gray-950 motion-reduce:transition-none";
const chip = (on: boolean) =>
	on
		? "border-brown bg-brown text-cream"
		: "border-brown/15 bg-gray-50 text-brown";
const panel =
	"fixed inset-x-4 top-18 m-0 max-h-[70dvh] w-auto overflow-y-auto rounded-card bg-cream p-4 text-brown shadow-lg backdrop:bg-transparent";
</script>

<template>
	<!-- Scrolls sideways when the row is too narrow. -my-4 py-4: room for the
	     pills' shadow, which the scroll box would cut off -->
	<div
		class="-my-4 flex min-w-0 flex-1 scrollbar-none gap-2 overflow-x-auto py-4"
	>
		<button
			type="button"
			:popovertarget="`${id}-place`"
			:class="pill"
			aria-label="Location filter"
		>
			<Icon name="lucide:map-pin" class="size-5 shrink-0" aria-hidden="true" />
			<span class="truncate">{{ placeLabel }}</span>
		</button>
		<button
			type="button"
			:popovertarget="`${id}-date`"
			:class="pill"
			aria-label="Date filter"
		>
			<Icon
				name="lucide:calendar-days"
				class="size-5 shrink-0"
				aria-hidden="true"
			/>
			<span class="truncate">{{ dateLabel }}</span>
		</button>
	</div>

	<!-- Location panel. No display class on the popover itself: it would show
	     it while closed (the browser hides it with display: none) -->
	<div :id="`${id}-place`" ref="placePanel" popover :class="panel">
		<div class="space-y-4">
			<div class="space-y-2">
				<label :for="`${id}-search`" class="text-sm font-semibold">
					Town or village
				</label>
				<input
					:id="`${id}-search`"
					v-model="query"
					type="search"
					autocomplete="off"
					placeholder="e.g. Kriens"
					class="block h-12 w-full rounded-full border border-brown/15 bg-gray-50 px-4 text-base text-brown placeholder:text-brown/50 focus:border-brown focus:outline-none"
				/>
			</div>

			<p v-if="searchError" class="text-sm text-red-700">{{ searchError }}</p>
			<ul v-else-if="results.length" class="divide-y divide-brown/10">
				<li v-for="place in results" :key="`${place.lng},${place.lat}`">
					<button
						type="button"
						class="w-full cursor-pointer py-2 text-left"
						@click="pickPlace(place)"
					>
						<span class="block font-semibold">{{ place.name }}</span>
						<span class="block text-sm opacity-70">{{ place.detail }}</span>
					</button>
				</li>
			</ul>

			<button
				type="button"
				class="flex h-10 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold disabled:cursor-wait disabled:opacity-70"
				:class="chip(false)"
				:disabled="locating"
				@click="useMyLocation"
			>
				<Icon name="lucide:locate-fixed" class="size-4" aria-hidden="true" />
				{{ locating ? "Finding you…" : "Use my location" }}
			</button>
			<p v-if="locateError" class="text-sm text-red-700">{{ locateError }}</p>

			<div class="space-y-3">
				<div class="flex items-baseline justify-between">
					<label :for="`${id}-radius`" class="text-sm font-semibold">
						Distance
					</label>
					<span class="text-sm font-semibold opacity-70" aria-hidden="true">
						{{ filter.place ? `${filter.radius} km` : "Anywhere" }}
					</span>
				</div>
				<!-- Drawn track, fill and knob, with the real range input stretched
				     invisibly over it (like MoodFilter), so dragging, tapping and arrow
				     keys work natively. Faded while Anywhere is on; moving it turns
				     the radius back on. touch-pan-y: the panel still scrolls -->
				<div
					class="relative h-8 transition-opacity duration-300 has-focus-visible:rounded-full has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brown"
					:class="!filter.place && 'opacity-40'"
				>
					<span
						class="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-brown/15"
						aria-hidden="true"
					/>
					<span
						class="absolute top-1/2 left-0 h-2 -translate-y-1/2 rounded-full bg-brown"
						:style="{
							width: `calc(${radiusPercent}% - ${radiusPercent * 0.015}rem + 0.75rem)`,
						}"
						aria-hidden="true"
					/>
					<!-- The knob's center moves from 0.75rem to 100% - 0.75rem, so it
					     never sticks out at the ends -->
					<span
						class="absolute top-1/2 size-6 -translate-y-1/2 rounded-full border border-brown/15 bg-gray-50 shadow-md"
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
					class="h-10 cursor-pointer rounded-full border px-4 text-sm font-semibold transition-colors duration-300"
					:class="chip(filter.place === null)"
					@click="pickPlace(null)"
				>
					Anywhere
				</button>
			</div>
		</div>
	</div>

	<!-- Date panel -->
	<div :id="`${id}-date`" ref="datePanel" popover :class="panel">
		<div class="space-y-4">
			<div class="flex flex-wrap gap-2">
				<button
					v-for="preset in PRESETS"
					:key="preset.label"
					type="button"
					:aria-pressed="filter.when === preset.value"
					class="h-10 cursor-pointer rounded-full border px-4 text-sm font-semibold transition-colors duration-300"
					:class="chip(filter.when === preset.value)"
					@click="pickWhen(preset.value)"
				>
					{{ preset.label }}
				</button>
			</div>
			<div class="space-y-2">
				<label :for="`${id}-day`" class="text-sm font-semibold">
					Pick a day
				</label>
				<input
					:id="`${id}-day`"
					type="date"
					:min="today"
					:value="filter.when === 'day' ? filter.day : ''"
					class="block h-12 w-full rounded-full border bg-gray-50 px-4 text-base text-brown focus:border-brown focus:outline-none"
					:class="filter.when === 'day' ? 'border-brown' : 'border-brown/15'"
					@change="pickDay"
				/>
			</div>
		</div>
	</div>
</template>
