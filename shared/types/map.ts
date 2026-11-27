// Map types used by MapView (app/components/Map/View.client.vue)

import type { FilterPlace } from "#shared/types/activity";

// A spot on the map, in degrees
export type MapPoint = { lng: number; lat: number };

// A pin showing an activity's cover: its photo, else its icon (null = gray).
// Tapping it selects `id`.
// label: what screen readers hear. faded: drawn see-through, behind the others
// (a near match of the mood filter)
export type MapMarker = MapPoint & {
	id: string;
	label: string;
	photo: string | null;
	icon: string | null;
	faded?: boolean;
};

// A place found by the location filter's search (usePlaceSearch). detail:
// where it is, e.g. "Lucerne, Switzerland"
export type PlaceResult = FilterPlace & { detail: string };

// Where the camera looks (Mapbox: center, zoom, pitch, bearing), to bring a map
// back to the same view
export type MapCamera = {
	center: MapPoint;
	zoom: number;
	pitch: number;
	bearing: number;
};
