// Map types used by MapView (app/components/Map/View.client.vue)

import type { FilterPlace } from "#shared/types/activity";

// A spot on the map, in degrees
export type MapPoint = { lng: number; lat: number };

// A pin with a popup that links to the page `to`
export type MapMarker = MapPoint & { label: string; to: string };

// A place found by the location filter's search (usePlaceSearch). detail:
// where it is, e.g. "Lucerne, Switzerland"
export type PlaceResult = FilterPlace & { detail: string };
