<script setup lang="ts">
// Mapbox map (Mapbox GL JS). The .client suffix renders it only in the
// browser, since Mapbox needs window. Every mount counts as one map load on
// the Mapbox account.
//
// Two uses:
//   <MapView :markers="..." />   pins with a popup that links to the activity
//                                 (center: flies there when it changes)
//   <MapView v-model:point="..." />   tap the map to set one point (form)
// Main build, not mapbox-gl/esm (used in the Mapbox npm guide): with
// fingerprinting protection (private mode) the ESM build never loads its
// Lite module and crashes on every frame (setupElevationDraw, v3.35)
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";

const props = withDefaults(
	defineProps<{ markers?: MapMarker[]; center?: MapPoint }>(),
	{ markers: () => [] },
);

// Where the map starts without a point: [lng, lat] of Lucerne, street level
const CENTER: [number, number] = [8.3093, 47.0502];
const ZOOM = 16;

// Picker mode: only when v-model:point is used. null = no point yet
const point = defineModel<MapPoint | null>("point");
const picker = point.value !== undefined;

// Same as ink in main.css; Mapbox colors the pin's SVG itself
const PIN_COLOR = "#3a2e28";

const container = useTemplateRef("container");
let map: mapboxgl.Map | null = null;
let markers: mapboxgl.Marker[] = [];
let pickedMarker: mapboxgl.Marker | null = null;

// Popup link built from DOM nodes: textContent never runs HTML from the
// label. The click goes through the router instead of reloading the page
const popupContent = (marker: MapMarker) => {
	const link = document.createElement("a");
	link.textContent = marker.label;
	link.className = "text-base font-medium text-ink underline";
	link.href = marker.to;
	link.addEventListener("click", (event) => {
		event.preventDefault();
		navigateTo(marker.to);
	});
	return link;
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
		center: point.value
			? [point.value.lng, point.value.lat]
			: props.center
				? [props.center.lng, props.center.lat]
				: CENTER,
		zoom: ZOOM,
		// Start tilted (0 = straight down, max 85) for a slight 3D view
		pitch: 50,
		// Replaced below by a compact one. The Mapbox logo itself must stay
		// visible (Mapbox docs: attribution)
		attributionControl: false,
		// Mapbox logo top right instead of bottom left (Mapbox docs: Map options)
		logoPosition: "top-right",
	});
	// Collapsed to an (i) button that shows the full text when tapped
	// (Mapbox docs: AttributionControl compact)
	map.addControl(new mapboxgl.AttributionControl({ compact: true }));
	// No zoom, compass or locate buttons: pinch, drag and rotate with gestures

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
// Same zoom, animated (Mapbox docs: map.flyTo())
watch(
	() => props.center,
	(center) => {
		if (center) map?.flyTo({ center: [center.lng, center.lat] });
	},
);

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
