<script setup lang="ts">
// Meeting point of an activity: a paper card with a map preview (one Mapbox
// static image with an ink pin, not a live map: no gestures in the page scroll,
// no map load), then the address and a "Route" pill to Google Maps. The
// address is looked up in the browser (Mapbox, only shown, never stored, like
// ActivityLocationField); until then or without one it says "Pinned on the map".
// Usage: <ActivityMeetingPoint :point="{ lng, lat }" />
const props = defineProps<{ point: MapPoint }>();

const { placeAt } = usePlaceSearch({ addresses: true });
const { data: place } = useAsyncData(
	() => `meeting-point-${props.point.lng},${props.point.lat}`,
	() => placeAt(props.point).catch(() => null),
	{ server: false, lazy: true },
);

// Static image: streets style, ink pin, 2:1 at double resolution (max 1280)
// Docs: https://docs.mapbox.com/api/maps/static-images/
const token = useRuntimeConfig().public.mapboxToken;
const mapUrl = computed(() => {
	const { lng, lat } = props.point;
	return `https://api.mapbox.com/styles/v1/mapbox/streets-v12/static/pin-l+2b2420(${lng},${lat})/${lng},${lat},15/600x300@2x?access_token=${token}`;
});

// Google Maps directions to the pin
// Docs: https://developers.google.com/maps/documentation/urls/get-started
const routeUrl = computed(
	() =>
		`https://www.google.com/maps/dir/?api=1&destination=${props.point.lat}%2C${props.point.lng}`,
);
</script>

<template>
	<div class="overflow-hidden rounded-card bg-paper">
		<!-- The map opens the route too. Mapbox's logo and attribution are
		     part of the image (required) -->
		<a
			:href="routeUrl"
			target="_blank"
			rel="noopener noreferrer"
			aria-label="Route to the meeting point"
			class="block focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
		>
			<img
				:src="mapUrl"
				alt=""
				loading="lazy"
				class="aspect-2/1 w-full bg-gray object-cover"
			/>
		</a>
		<div class="flex items-center gap-4 p-4">
			<span
				class="grid size-12 shrink-0 place-items-center rounded-small bg-sand text-ink"
				aria-hidden="true"
			>
				<Icon name="nav:map-pin" class="size-6" />
			</span>
			<div class="min-w-0 flex-1">
				<p class="text-base font-bold">
					{{ place?.name ?? "Pinned on the map" }}
				</p>
				<p v-if="place?.detail" class="text-sm text-muted">
					{{ place.detail }}
				</p>
			</div>
			<a
				:href="routeUrl"
				target="_blank"
				rel="noopener noreferrer"
				class="flex h-11 shrink-0 hover-grow items-center gap-2 rounded-pill bg-cream pr-4 pl-3 text-sm font-bold text-ink"
			>
				<Icon name="nav:send" class="size-5" aria-hidden="true" />
				Route
			</a>
		</div>
	</div>
</template>
