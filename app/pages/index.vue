<script setup lang="ts">
useHead({
	title: "Discover",
});

const { points, error } = await useActivityMap();

// Mood filter in the sheet below the map. Empty = any level of that mood
const emptyFilter = (): MoodFilter => ({
	mood_energy: [],
	mood_social: [],
	mood_adventure: [],
});
const moodFilter = ref(emptyFilter());
const filterOpen = ref(false);

const filtering = computed(() =>
	Object.values(moodFilter.value).some((levels) => levels.length),
);

// An activity shows when each filtered mood has one of the picked levels
const visiblePoints = computed(() =>
	(points.value ?? []).filter((point) =>
		MOODS.every(({ key }) => {
			const levels = moodFilter.value[key];
			return !levels.length || levels.includes(point[key]);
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
		<!-- The map fills the screen edge to edge, down to the peeking filter
		     sheet above the bottom nav, and sits behind the header. The gray
		     shows until the map has loaded -->
		<div
			class="fixed inset-x-0 top-0 bottom-[calc(var(--nav-height)+var(--sheet-peek))] bg-gray-100"
		>
			<MapView :markers="markers" class="h-full" />
		</div>

		<!-- relative: stacks above the fixed map -->
		<div class="relative space-y-4">
			<NavHeader title="Discover" />
			<UiAlert v-if="error" type="error">
				{{ apiErrorMessage(error) }}
			</UiAlert>
		</div>

		<UiSheet
			v-model:open="filterOpen"
			title="Mood"
			:meta="filtering ? visibleCount : undefined"
		>
			<MoodFilter v-model="moodFilter" />
			<div class="grid grid-cols-2 gap-2">
				<UiButton :disabled="!filtering" @click="moodFilter = emptyFilter()">
					Clear
				</UiButton>
				<UiButton @click="filterOpen = false">Show {{ visibleCount }}</UiButton>
			</div>
		</UiSheet>
	</div>
</template>
