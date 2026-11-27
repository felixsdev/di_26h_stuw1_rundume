<script setup lang="ts">
// Location of an activity: a paper row (pin, "Location", the place or a hint,
// chevron) that opens a popup with an address search and the map. Picking a
// result or tapping the map sets the point. The row shows the address of the
// point (Mapbox reverse lookup, only shown, never stored).
// Usage: <ActivityLocationField v-model="location" />
const point = defineModel<MapPoint | null>({ required: true });

const { search, nameOf } = usePlaceSearch({ addresses: true });
const open = ref(false);

// --- Name of the point ---

const name = ref<string | null>(null);
// The point the name belongs to, so a late answer for an older one is dropped
let named: MapPoint | null = null;
const nameIt = async (value: MapPoint | null) => {
	if (value === named) return;
	named = value;
	name.value = null;
	if (!value) return;
	const found = await nameOf(value).catch(() => null);
	if (named === value) name.value = found;
};
// Only in the browser: the lookup is just for showing
onMounted(() => watch(point, nameIt, { immediate: true }));

// --- Search ---

const query = ref("");
const results = ref<PlaceResult[]>([]);
const searchError = ref("");
// Where the map flies to after a search result is picked
const center = ref<MapPoint>();

// Searches 300 ms after the last key, from 2 letters on (like FilterChips).
// Only the newest answer counts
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

const pickPlace = (place: PlaceResult) => {
	const picked = { lng: place.lng, lat: place.lat };
	// The name is known already, no lookup needed
	named = picked;
	name.value = place.name;
	point.value = picked;
	center.value = picked;
	query.value = "";
	results.value = [];
};

const id = useId();
</script>

<template>
	<div>
		<button
			type="button"
			class="group flex w-full press-card cursor-pointer items-center gap-4 rounded-card bg-paper p-4 text-left focus-visible:outline-2 focus-visible:outline-ink"
			@click="open = true"
		>
			<Icon
				name="nav:map-pin"
				class="size-6 shrink-0 text-ink"
				aria-hidden="true"
			/>
			<span class="min-w-0 flex-1">
				<span class="block text-sm text-muted">Location</span>
				<span
					class="block truncate text-base"
					:class="point ? 'text-ink' : 'text-muted'"
				>
					{{
						point
							? (name ?? "Set on the map")
							: "Search an address or meeting point"
					}}
				</span>
			</span>
			<Icon
				name="nav:chevron-right"
				class="size-5 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
				aria-hidden="true"
			/>
		</button>

		<UiDialog v-model:open="open" title="Location">
			<label :for="`${id}-search`" class="relative block">
				<span class="sr-only">Search an address</span>
				<Icon
					name="nav:search"
					class="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink"
					aria-hidden="true"
				/>
				<input
					:id="`${id}-search`"
					v-model="query"
					type="search"
					autocomplete="off"
					placeholder="Search an address"
					class="field rounded-pill! pl-12"
				/>
			</label>
			<p v-if="searchError" class="text-sm text-red-700">{{ searchError }}</p>
			<ul v-else-if="results.length" class="rounded-card bg-paper px-4">
				<li v-for="place in results" :key="`${place.lng},${place.lat}`">
					<button
						type="button"
						class="group min-h-11 w-full cursor-pointer py-2 text-left"
						@click="pickPlace(place)"
					>
						<span
							class="block font-bold group-hover:underline group-active:underline"
						>
							{{ place.name }}
						</span>
						<span class="block text-sm text-muted">{{ place.detail }}</span>
					</button>
				</li>
			</ul>
			<p class="text-sm text-muted">Or tap the map to set the pin</p>
			<!-- Only mounted while open: every mount is one Mapbox map load -->
			<div class="h-72 overflow-hidden rounded-card bg-sand">
				<MapView
					v-if="open"
					v-model:point="point"
					:center="center"
					class="h-full"
				/>
			</div>
			<UiButton variant="primary" class="w-full" @click="open = false">
				Done
			</UiButton>
		</UiDialog>
	</div>
</template>
