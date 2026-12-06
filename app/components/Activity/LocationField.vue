<script setup lang="ts">
// Location of an activity: a paper row (pin, "Location", the place or a hint,
// chevron) that opens a popup with an address search and the map. Picking a
// result or tapping the map sets the point. The row shows the address of the
// point (Mapbox reverse lookup, only shown, never stored).
// Usage: <ActivityLocationField v-model="location" />
const point = defineModel<MapPoint | null>({ required: true });

const { nameOf } = usePlaceSearch({ addresses: true });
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

// Address search (usePlaceQuery: waits for a pause in typing, like FilterChips)
const { query, results, searchError } = usePlaceQuery({ addresses: true });
// Where the map flies to after a search result is picked
const center = ref<MapPoint>();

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
				<span class="block type-label">{{
					$t("activity.location.label")
				}}</span>
				<span
					class="block truncate text-base"
					:class="point ? 'text-ink' : 'text-muted'"
				>
					{{
						point
							? (name ?? $t("activity.location.setOnMap"))
							: $t("activity.location.searchPrompt")
					}}
				</span>
			</span>
			<Icon
				name="nav:chevron-right"
				class="size-5 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
				aria-hidden="true"
			/>
		</button>

		<UiDialog v-model:open="open" :title="$t('activity.location.label')">
			<label :for="`${id}-search`" class="relative block">
				<span class="sr-only">{{ $t("activity.location.search") }}</span>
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
					:placeholder="$t('activity.location.search')"
					class="field pl-12"
				/>
			</label>
			<UiAlert v-if="searchError" type="error">{{ searchError }}</UiAlert>
			<ul v-else-if="results.length" class="rounded-card bg-paper px-4">
				<li v-for="place in results" :key="`${place.lng},${place.lat}`">
					<button
						type="button"
						class="group min-h-11 w-full cursor-pointer rounded-small py-2 text-left focus-visible:outline-2 focus-visible:outline-ink"
						@click="pickPlace(place)"
					>
						<span
							class="block text-base font-bold group-hover:underline group-active:underline"
						>
							{{ place.name }}
						</span>
						<span class="block text-sm text-muted">{{ place.detail }}</span>
					</button>
				</li>
			</ul>
			<p class="text-sm text-muted">{{ $t("activity.location.tapMap") }}</p>
			<!-- Only mounted while open: every mount is one Mapbox map load -->
			<div class="h-[50dvh] overflow-hidden rounded-card bg-sand">
				<MapView
					v-if="open"
					v-model:point="point"
					:center="center"
					class="h-full"
				/>
			</div>
			<UiButton variant="primary" class="w-full" @click="open = false">
				{{ $t("common.done") }}
			</UiButton>
		</UiDialog>
	</div>
</template>
