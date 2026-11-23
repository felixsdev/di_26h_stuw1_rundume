<script setup lang="ts">
useHead({
	title: "Discover",
});

const { points, error } = await useActivityMap();
// Header filters (location, date), shared with the category pages
const { filter, filtering: headerFiltering, matches } = useActivityFilter();

// Mood filter in the sheet below the map. 0 = any level of that mood
const moodFilter = ref<MoodFilter>({
	mood_energy: 0,
	mood_social: 0,
	mood_adventure: 0,
});
const filterOpen = ref(false);

const filtering = computed(
	() =>
		headerFiltering.value ||
		Object.values(moodFilter.value).some((level) => level > 0),
);

// An activity shows when it passes the header filters and each filtered mood
// has the picked level
const visiblePoints = computed(() =>
	(points.value ?? []).filter(
		(point) =>
			matches(point) &&
			MOODS.every(({ key }) => {
				const level = moodFilter.value[key];
				return !level || point[key] === level;
			}),
	),
);

// "1 activity", "3 activities"
const visibleCount = computed(() => {
	const count = visiblePoints.value.length;
	return `${count} ${count === 1 ? "activity" : "activities"}`;
});

// Each pin shows the creator's avatar
const markers = computed<MapMarker[]>(() =>
	visiblePoints.value.map((point) => ({
		id: point.id,
		lng: point.lng,
		lat: point.lat,
		label: point.name,
		avatar: point.owner,
	})),
);

// Tapped pin: its activity shows as a card above the nav. Gone when the
// filters hide it
const selectedId = ref<string | null>(null);
const selected = computed(() =>
	visiblePoints.value.find((point) => point.id === selectedId.value),
);
// Card and open sheet would cover each other: one closes the other
watch(selectedId, (id) => {
	if (id) filterOpen.value = false;
});
watch(filterOpen, (open) => {
	if (open) selectedId.value = null;
});
</script>

<template>
	<!-- No space-y-4 on the root (styleguide exception): it would give the map a
	     bottom margin, which shrinks the fixed box and leaves a gap above the nav.
	     The content below has its own stack -->
	<div>
		<!-- The map fills the whole screen, behind the header, the glass nav and
		     the filter sheet. It flies to the location filter's place. The sand shows until the map has loaded. The Mapbox
		     logo (top right) moves down below the header's profile button -->
		<div class="fixed inset-0 bg-sand [&_.mapboxgl-ctrl-top-right]:top-18">
			<MapView
				v-model:selected="selectedId"
				:markers="markers"
				:center="filter.place ?? undefined"
				class="h-full"
			/>
		</div>

		<!-- relative: stacks above the fixed map -->
		<div class="relative space-y-4">
			<!-- Filters instead of a title -->
			<NavHeader filters />
			<UiAlert v-if="error" type="error">
				{{ apiErrorMessage(error) }}
			</UiAlert>
		</div>

		<UiSheet
			v-model:open="filterOpen"
			title="What are you in the mood for?"
			:meta="filtering ? visibleCount : undefined"
		>
			<MoodFilter v-model="moodFilter" />
		</UiSheet>

		<!-- Preview of the tapped pin, fixed above the nav and over the sheet's
		     peek (z-10 > the sheet's z-5) -->
		<div
			v-if="selected"
			class="fixed inset-x-0 bottom-(--nav-height) z-10 px-4 pb-2"
		>
			<ActivityCard :activity="selected" class="shadow-lg" />
		</div>
	</div>
</template>
