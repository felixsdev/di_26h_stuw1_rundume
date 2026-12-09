<script setup lang="ts">
// Mapbox map (Mapbox GL JS). The .client suffix renders it only in the
// browser, since Mapbox needs window. Every mount counts as one map load on
// the Mapbox account.
//
// Two uses:
//   <MapView :markers="..." v-model:selected="id" />   activity pins; tapping
//                                 one selects its id, tapping the map clears it
//                                 (center: flies there when it changes)
//   <MapView v-model:point="..." />   tap the map to set one point (form)
//   v-model:camera: the parent keeps the last view, the map reopens on it
//   radius (km, with center): draws that circle around the center. The map
//                                 starts at street level as usual and frames
//                                 the circle only when center or radius change
//   you: the user's own position (useMyPosition), a dot under the pins
// Mapbox GL JS (about 1.9 MB) is imported on mount, not up front, so the
// page around the map renders without waiting for it.
// Main build, not mapbox-gl/esm (used in the Mapbox npm guide): with
// fingerprinting protection (private mode) the ESM build never loads its
// Lite module and crashes on every frame (setupElevationDraw, v3.35)
import type { Feature, FeatureCollection } from "geojson";
import type mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";

const props = withDefaults(
	defineProps<{
		markers?: MapMarker[];
		center?: MapPoint;
		radius?: number;
		you?: MapPoint | null;
	}>(),
	{ markers: () => [] },
);

// Where the map starts without a point: [lng, lat] of Lucerne, street level
const { locale, t } = useI18n();
const CENTER: [number, number] = [8.3093, 47.0502];
const ZOOM = 16;

// Picker mode: only when v-model:point is used. null = no point yet
const point = defineModel<MapPoint | null>("point");
const picker = point.value !== undefined;

// Id of the tapped pin, null = none
const selected = defineModel<string | null>("selected", { default: null });

// Last camera, kept by the parent so the map opens on the same view after
// coming back. Only used with v-model:camera; null = not moved yet (default
// view)
const camera = defineModel<MapCamera | null>("camera");

// Same as ink in main.css; Mapbox colors the pin's SVG itself
const PIN_COLOR = "#2b2420";

const container = useTemplateRef("container");
// The library, once loaded (onMounted). Set before map, so whatever runs
// with a map can use it
let mapbox: typeof mapboxgl | null = null;
let map: mapboxgl.Map | null = null;
// The activity pins by id, with the data each was drawn from
let markers = new Map<string, { marker: mapboxgl.Marker; data: MapMarker }>();
let pickedMarker: mapboxgl.Marker | null = null;
let youMarker: mapboxgl.Marker | null = null;
let resizeObserver: ResizeObserver | null = null;

// The activity icons as SVG text (Vite docs: glob import), each loaded on first
// use. <Icon> can't be used in pins: Mapbox gets plain DOM nodes
const ICONS = import.meta.glob<string>("../../assets/icons/activities/*.svg", {
	query: "?raw",
	import: "default",
});

// Pin: the activity's cover like ActivityCover (photo, or icon on its pastel
// color: utils/iconBlob.ts, or gray) in a paper ring, 56 px so the photo or
// icon reads at a glance, with a tip pointing at the spot (anchor bottom).
// Built from DOM nodes: the label never becomes HTML, only our own SVG files do.
// The selected one grows and turns ink (.pin-selected on the button), with a
// mouse a hovered one grows a little (hover-grow look). A faded
// one is smaller and gray (no see-through, styleguide Look) and lies behind
// the solid ones (stack below).
// Mapbox moves the button with `transform`, so the button itself gets no
// transform or transition (it would animate its position and jump): the
// inner span scales instead, from the tip
const pinElement = (marker: MapMarker) => {
	const pin = document.createElement("button");
	pin.type = "button";
	pin.className =
		"group block cursor-pointer rounded-pill focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
	pin.setAttribute("aria-label", marker.label);

	// A faded pin turns solid while selected
	const body = document.createElement("span");
	body.className = `flex origin-bottom flex-col items-center transition-[scale,filter] duration-200 group-[:hover:not(.pin-selected)]:scale-105 group-[:active:not(.pin-selected)]:scale-95 group-[.pin-selected]:scale-115 group-[.pin-selected]:grayscale-0 motion-reduce:transition-none ${marker.faded ? "scale-90 grayscale" : ""}`;

	const head = document.createElement("span");
	head.className = `grid size-14 place-items-center overflow-hidden rounded-pill border-3 border-paper text-ink shadow-float group-[.pin-selected]:border-ink ${!marker.photo && marker.icon ? iconBlob(marker.icon).background : "bg-gray"}`;
	if (marker.photo) {
		const photo = document.createElement("img");
		photo.src = marker.photo;
		photo.alt = "";
		photo.className = "size-full object-cover";
		head.append(photo);
	} else if (marker.icon) {
		const load = ICONS[`../../assets/icons/activities/${marker.icon}.svg`];
		load?.().then((svg) => {
			head.innerHTML = svg;
			// Same size as in ActivityCover
			head.firstElementChild?.setAttribute("class", "size-3/5");
		});
	}

	// Triangle from borders, in the ring's color
	const tip = document.createElement("span");
	tip.className =
		"-mt-px size-0 border-x-9 border-t-11 border-x-transparent border-t-paper group-[.pin-selected]:border-t-ink";

	body.append(head, tip);
	pin.append(body);
	pin.addEventListener("click", () => {
		selected.value = marker.id;
	});
	return pin;
};

// Stacks the pins: lower on screen (closer to the viewer) lies in front, faded
// ones behind all solid ones. Selecting doesn't restack. Only rotating and
// tilting change which pin is lower on screen (panning and zooming keep the
// order), so it runs on those and once a move ends, not on every frame.
// map.project() gives pixels in the container (Mapbox docs: map.project()),
// MAX_VALUE behind the camera
const stack = () => {
	if (!map) return;
	for (const { marker, data } of markers.values()) {
		const y = Math.min(Math.max(map.project(marker.getLngLat()).y, 0), 9999);
		const layer = data.faded ? 0 : 1;
		marker.getElement().style.zIndex = String(layer * 10000 + Math.round(y));
	}
};

// Rings the selected pin (it keeps its place in the stack)
const highlight = () => {
	for (const [id, { marker }] of markers) {
		marker.getElement().classList.toggle("pin-selected", id === selected.value);
	}
};

// Whether a pin can stay as it is drawn (its position may still move)
const sameLook = (a: MapMarker, b: MapMarker) =>
	a.label === b.label &&
	a.photo === b.photo &&
	a.icon === b.icon &&
	!!a.faded === !!b.faded;

// Updates the pins in place: only new or changed ones are built (a filter
// change or a reload of the same pins keeps the others, and their photos)
const drawMarkers = () => {
	if (!map || !mapbox) return;
	const next = new Map(props.markers.map((data) => [data.id, data]));
	for (const [id, entry] of markers) {
		const data = next.get(id);
		if (data && sameLook(entry.data, data)) continue;
		entry.marker.remove();
		markers.delete(id);
	}
	for (const data of props.markers) {
		const entry = markers.get(data.id);
		if (entry) {
			entry.data = data;
			entry.marker.setLngLat([data.lng, data.lat]);
			continue;
		}
		markers.set(data.id, {
			// anchor bottom: the tip sits on the spot (Mapbox docs: Marker anchor)
			marker: new mapbox.Marker({ element: pinElement(data), anchor: "bottom" })
				.setLngLat([data.lng, data.lat])
				.addTo(map),
			data,
		});
	}
	highlight();
	stack();
};

// Moves the single picker pin to the current point, or removes it
const drawPoint = () => {
	if (!map || !mapbox) return;
	if (!point.value) {
		pickedMarker?.remove();
		pickedMarker = null;
		return;
	}
	pickedMarker ??= new mapbox.Marker({ color: PIN_COLOR });
	pickedMarker.setLngLat([point.value.lng, point.value.lat]).addTo(map);
};

// The user's position: an ink dot in a paper ring, like the pins' ring, small
// so it never hides a pin. Not a button: tapping it does nothing. It stays
// behind the pins (no z-index, theirs are set in stack)
const drawYou = () => {
	if (!map || !mapbox) return;
	if (!props.you) {
		youMarker?.remove();
		youMarker = null;
		return;
	}
	if (!youMarker) {
		const dot = document.createElement("span");
		dot.className =
			"block size-4 rounded-pill border-3 border-paper bg-ink shadow-float";
		dot.setAttribute("role", "img");
		dot.setAttribute("aria-label", t("discover.youAreHere"));
		youMarker = new mapbox.Marker({ element: dot });
	}
	youMarker.setLngLat([props.you.lng, props.you.lat]).addTo(map);
};

// Radius circle: a GeoJSON polygon around the center, null = none (no center
// or radius). Its bounds, [west, south, east, north], frame the view on it
const circle = computed(() => {
	if (!props.center || !props.radius) return null;
	const ring = circleRing(props.center, props.radius);
	const lngs = ring.map(([lng]) => lng);
	const lats = ring.map(([, lat]) => lat);
	return {
		feature: {
			type: "Feature",
			properties: {},
			geometry: { type: "Polygon", coordinates: [ring] },
		} satisfies Feature,
		bounds: [
			Math.min(...lngs),
			Math.min(...lats),
			Math.max(...lngs),
			Math.max(...lats),
		] as [number, number, number, number],
	};
});
// Room around the circle when framing it, in px (Mapbox docs: fitBounds padding)
const CIRCLE_PADDING = 24;
const EMPTY: FeatureCollection = {
	type: "FeatureCollection",
	features: [],
};

// Sets the circle source's shape. Runs only once the style has loaded: sources
// and layers can't be added before (Mapbox example: GeoJSON polygon)
const drawCircle = () => {
	const source = map?.getSource<mapboxgl.GeoJSONSource>("radius");
	source?.setData(circle.value?.feature ?? EMPTY);
};

// Read once during setup: composables can't be called after the await below
const accessToken = useRuntimeConfig().public.mapboxToken;
let unmounted = false;

onMounted(async () => {
	// .client components render their template only after mounting, so wait
	// one tick for the container (Nuxt docs, components: .client components)
	await nextTick();
	// Cached by the browser after the first map
	mapbox ??= (await import("mapbox-gl")).default;
	// Left the page in the meantime (also while it loaded): no map to create
	if (unmounted || !container.value) return;
	map = new mapbox.Map({
		accessToken,
		// Our style in Mapbox Studio: Mapbox Standard (3D buildings, trees)
		// in the palette of main.css. Same style as ActivityMeetingPoint
		style: "mapbox://styles/felixsteiner/cmxg6c87s006j01s4cnf6gj3f",
		// Place names on the map in the app's language
		language: locale.value,
		container: container.value,
		// A saved camera (back on the page) comes first, then an existing point
		// (edit form), then the default center
		center: camera.value
			? [camera.value.center.lng, camera.value.center.lat]
			: point.value
				? [point.value.lng, point.value.lat]
				: props.center
					? [props.center.lng, props.center.lat]
					: CENTER,
		zoom: camera.value?.zoom ?? ZOOM,
		// Start tilted (0 = straight down, max 85) for a slight 3D view
		pitch: camera.value?.pitch ?? 50,
		bearing: camera.value?.bearing ?? 0,
		// Mapbox logo (bottom left) and text attribution (bottom right) stay at
		// their defaults: both are required and must stay visible. The text
		// collapses to an (i) button by itself on maps under 640 px wide
		// (Mapbox docs: attribution, AttributionControl). A parent with
		// something over the bottom edge moves .mapboxgl-ctrl-bottom-* up
	});
	// No zoom, compass or locate buttons: pinch, drag and rotate with gestures

	if (picker) {
		map.on("click", (event) => {
			point.value = { lng: event.lngLat.lng, lat: event.lngLat.lat };
		});
	} else {
		// Tapping the map itself clears the selection. A tap on a pin also
		// reaches the map, so those are skipped
		map.on("click", (event) => {
			const target = event.originalEvent.target as Element | null;
			if (!target?.closest(".mapboxgl-marker")) selected.value = null;
		});
	}
	// Restack when the screen order can change (see stack)
	map.on("rotate", stack);
	map.on("pitch", stack);
	map.on("moveend", stack);
	// Saves the camera once a move has ended (Mapbox docs: moveend), for
	// v-model:camera
	map.on("moveend", () => {
		if (!map || camera.value === undefined) return;
		const center = map.getCenter();
		camera.value = {
			center: { lng: center.lng, lat: center.lat },
			zoom: map.getZoom(),
			pitch: map.getPitch(),
			bearing: map.getBearing(),
		};
	});
	// Radius circle: a light ink fill with an ink outline, under the pins
	// (markers are DOM nodes, always above the map's layers)
	map.on("load", () => {
		map?.addSource("radius", {
			type: "geojson",
			data: circle.value?.feature ?? EMPTY,
		});
		map?.addLayer({
			id: "radius-fill",
			type: "fill",
			source: "radius",
			paint: { "fill-color": PIN_COLOR, "fill-opacity": 0.08 },
		});
		map?.addLayer({
			id: "radius-line",
			type: "line",
			source: "radius",
			paint: { "line-color": PIN_COLOR, "line-width": 2, "line-opacity": 0.6 },
		});
	});
	drawMarkers();
	drawPoint();
	drawYou();

	// Mapbox only follows window resizes (trackResize). A map in a popup
	// starts at 0 px while the popup is closed, so follow the container too
	// (Mapbox docs: map.resize())
	resizeObserver = new ResizeObserver(() => map?.resize());
	resizeObserver.observe(container.value);

	// Mapbox measures with getBoundingClientRect, which includes transforms.
	// A UiDialog grows in from scale-95, so a map mounted inside it would keep
	// a canvas 5% too small (gap right and bottom). The ResizeObserver misses
	// this (scale doesn't change layout size), so resize once the dialog's own
	// transition ends
	dialog = container.value.closest("dialog");
	dialog?.addEventListener("transitionend", onDialogTransitionEnd);
});

let dialog: HTMLDialogElement | null = null;
const onDialogTransitionEnd = (event: TransitionEvent) => {
	if (event.target === dialog) map?.resize();
};

// The parent passes a new list whenever its pins change (a computed)
watch(() => props.markers, drawMarkers);
watch(point, drawPoint, { deep: true });
watch(() => props.you, drawYou);
watch(selected, highlight);
// New center or radius: with a circle, redraw it and frame it (Mapbox docs:
// map.fitBounds()), else fly there at the same zoom (map.flyTo())
watch(circle, drawCircle);
watch(
	() => [props.center, props.radius] as const,
	([center]) => {
		if (circle.value)
			map?.fitBounds(circle.value.bounds, { padding: CIRCLE_PADDING });
		else if (center) map?.flyTo({ center: [center.lng, center.lat] });
	},
);

// Frees the map's WebGL context and listeners (Mapbox docs: map.remove())
onUnmounted(() => {
	unmounted = true;
	resizeObserver?.disconnect();
	dialog?.removeEventListener("transitionend", onDialogTransitionEnd);
	map?.remove();
	map = null;
});
</script>

<!-- The parent sets the height (and a border, if any) with class. No comment
     inside <template>: it would make the root a fragment and drop that class -->
<template>
	<div ref="container" class="w-full" />
</template>
