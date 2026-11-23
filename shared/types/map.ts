// Map types used by MapView (app/components/Map/View.client.vue)

import type { FilterPlace } from "#shared/types/activity";

// A spot on the map, in degrees
export type MapPoint = { lng: number; lat: number };

// A pin showing the avatar of the username `avatar`. Tapping it selects `id`.
// label: what screen readers hear
export type MapMarker = MapPoint & {
	id: string;
	label: string;
	avatar: string;
};

// A place found by the location filter's search (usePlaceSearch). detail:
// where it is, e.g. "Lucerne, Switzerland"
export type PlaceResult = FilterPlace & { detail: string };
