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

// Each pin's popup shows the name and links to the activity
const markers = computed<MapMarker[]>(() =>
	visiblePoints.value.map((point) => ({
		lng: point.lng,
		lat: point.lat,
		label: point.name,
		to: `/activities/${point.slug}`,
	})),
);
</script>

<template>
	<!-- No space-y-4 on the root (styleguide exception): it would give the map a
	     bottom margin, which shrinks the fixed box and leaves a gap above the nav.
	     The content below has its own stack -->
	<div>
		<!-- The map fills the whole screen, behind the header, the glass nav and
		     the filter sheet. It flies to the location filter's place. The gray shows until the map has loaded. The Mapbox
		     logo (top right) moves down below the header's profile button -->
		<div class="fixed inset-0 bg-gray-100 [&_.mapboxgl-ctrl-top-right]:top-16">
			<MapView
				:markers="markers"
				:center="filter.place ?? undefined"
				class="h-full"
			/>
		</div>

		<!-- relative: stacks above the fixed map -->
		<div class="relative space-y-4">
			<!-- Filters instead of a title. Glass always on: the page doesn't
			     scroll, and the map shows behind the header -->
			<NavHeader filters glass />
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
	</div>
</template>
