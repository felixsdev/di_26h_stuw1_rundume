<script setup lang="ts">
useHead({
	title: "Discover",
});

const { points, error } = await useActivityMap();

// Each pin's popup shows the name and links to the activity
const markers = computed<MapMarker[]>(() =>
	(points.value ?? []).map((point) => ({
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
		<!-- The map fills the screen edge to edge, down to the bottom nav, and
		     sits behind the header. The gray shows until the map has loaded -->
		<div class="fixed inset-x-0 top-0 bottom-(--nav-height) bg-gray-100">
			<MapView :markers="markers" class="h-full" />
		</div>

		<!-- relative: stacks above the fixed map -->
		<div class="relative space-y-4">
			<NavHeader title="Discover" />
			<UiAlert v-if="error" type="error">
				{{ apiErrorMessage(error) }}
			</UiAlert>
		</div>
	</div>
</template>
