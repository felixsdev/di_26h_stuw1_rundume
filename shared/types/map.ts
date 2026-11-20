// Map types used by MapView (app/components/Map/View.client.vue)

// A spot on the map, in degrees
export type MapPoint = { lng: number; lat: number };

// A pin with a popup that links to the page `to`
export type MapMarker = MapPoint & { label: string; to: string };
