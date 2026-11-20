// Map types used by MapView (app/components/Map/View.client.vue)

// A spot on the map, in degrees
export type MapPoint = { lng: number; lat: number };

// A pin with a popup. With `to`, the popup links to that page
export type MapMarker = MapPoint & { label: string; to?: string };
