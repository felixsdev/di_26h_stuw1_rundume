<script setup lang="ts">
// Mapbox map (Mapbox GL JS). The .client suffix renders it only in the
// browser, since Mapbox needs window. Every mount counts as one map load on
// the Mapbox account.
//
// Two uses:
//   <MapView :markers="..." />   pins with a popup that links to `to`
//   <MapView v-model:point="..." />   tap the map to set one point (form)
import * as mapboxgl from "mapbox-gl/esm";
import "mapbox-gl/dist/mapbox-gl.css";

const props = withDefaults(
	defineProps<{
		// [lng, lat], Lucerne
		center?: [number, number];
		zoom?: number;
		markers?: MapMarker[];
	}>(),
	{ center: () => [8.3093, 47.0502], zoom: 16, markers: () => [] },
);

// Picker mode: only when v-model:point is used. null = no point yet
const point = defineModel<MapPoint | null>("point");
const picker = point.value !== undefined;

// Same black as gray-950 in main.css; Mapbox colors the pin's SVG itself
const PIN_COLOR = "#000000";

const container = useTemplateRef("container");
let map: mapboxgl.Map | null = null;
let markers: mapboxgl.Marker[] = [];
let pickedMarker: mapboxgl.Marker | null = null;

// Popup content built from DOM nodes: textContent never runs HTML from the
// label. The click goes through the router instead of reloading the page
const popupContent = (marker: MapMarker) => {
	const element = document.createElement(marker.to ? "a" : "span");
	element.textContent = marker.label;
	element.className = "text-base text-gray-950 underline";
	if (marker.to && element instanceof HTMLAnchorElement) {
		const to = marker.to;
		element.href = to;
		element.addEventListener("click", (event) => {
			event.preventDefault();
			navigateTo(to);
		});
	}
	return element;
};

const drawMarkers = () => {
	if (!map) return;
	for (const marker of markers) marker.remove();
	markers = props.markers.map((marker) =>
		new mapboxgl.Marker({ color: PIN_COLOR })
			.setLngLat([marker.lng, marker.lat])
			.setPopup(
				new mapboxgl.Popup({ offset: 24 }).setDOMContent(popupContent(marker)),
			)
			.addTo(map!),
	);
};

// Moves the single picker pin to the current point, or removes it
const drawPoint = () => {
	if (!map) return;
	if (!point.value) {
		pickedMarker?.remove();
		pickedMarker = null;
		return;
	}
	pickedMarker ??= new mapboxgl.Marker({ color: PIN_COLOR });
	pickedMarker.setLngLat([point.value.lng, point.value.lat]).addTo(map);
};

// Read once during setup: composables can't be called after the await below
const accessToken = useRuntimeConfig().public.mapboxToken;
let unmounted = false;

onMounted(async () => {
	// .client components render their template only after mounting, so wait
	// one tick for the container (Nuxt docs, components: .client components)
	await nextTick();
	// Left the page in the meantime: no map to create
	if (unmounted || !container.value) return;
	map = new mapboxgl.Map({
		accessToken,
		container: container.value,
		// An existing point (edit form) is shown instead of the default center
		center: point.value ? [point.value.lng, point.value.lat] : props.center,
		zoom: props.zoom,
		// Start tilted (0 = straight down, max 85) for a slight 3D view
		pitch: 50,
		// Replaced below by a compact one. The Mapbox logo itself must stay
		// visible (Mapbox docs: attribution)
		attributionControl: false,
	});
	// Collapsed to an (i) button that shows the full text when tapped
	// (Mapbox docs: AttributionControl compact)
	map.addControl(new mapboxgl.AttributionControl({ compact: true }));
	// Bottom right: the top right is where the profile button sits on Discover
	// Drag the compass to rotate and tilt the map; visualizePitch tilts the
	// compass icon to show the current pitch (Mapbox docs: NavigationControl)
	map.addControl(
		new mapboxgl.NavigationControl({ visualizePitch: true }),
		"bottom-right",
	);
	// Button that shows the user's location as a dot and follows it while on
	// (Mapbox example "Locate the user"). The browser asks for permission on
	// the first tap; it only works over HTTPS or on localhost
	map.addControl(
		new mapboxgl.GeolocateControl({
			positionOptions: { enableHighAccuracy: true },
			trackUserLocation: true,
			showUserHeading: true,
		}),
		"bottom-right",
	);

	if (picker) {
		map.on("click", (event) => {
			point.value = { lng: event.lngLat.lng, lat: event.lngLat.lat };
		});
	}
	drawMarkers();
	drawPoint();
});

watch(() => props.markers, drawMarkers, { deep: true });
watch(point, drawPoint, { deep: true });

// Frees the map's WebGL context and listeners (Mapbox docs: map.remove())
onUnmounted(() => {
	unmounted = true;
	map?.remove();
	map = null;
});
</script>

<!-- The parent sets the height (and a border, if any) with class. No comment
     inside <template>: it would make the root a fragment and drop that class -->
<template>
	<div ref="container" class="w-full" />
</template>
