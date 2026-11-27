// Finds places with the Mapbox Geocoding API, the same token as the map.
// Towns and villages in Switzerland (location filter, FilterChips), with
// `{ addresses: true }` also streets and addresses (activity location,
// ActivityLocationField). English names. No POIs: v6 doesn't have them. Results are only shown, never stored (Mapbox terms:
// temporary results). Errors are thrown.
// Docs: https://docs.mapbox.com/api/search/geocoding/
//
// Usage:
//   const { search, nameOf } = usePlaceSearch();
//   const places = await search("Kriens");
//   const name = await nameOf({ lng, lat }); // "Kriens", or null
//   const { search } = usePlaceSearch({ addresses: true });

const GEOCODING = "https://api.mapbox.com/search/geocode/v6";

type Feature = {
	properties: {
		name: string;
		place_formatted?: string;
		coordinates: { longitude: number; latitude: number };
	};
};

export const usePlaceSearch = ({ addresses = false } = {}) => {
	const token = useRuntimeConfig().public.mapboxToken;
	const common = {
		access_token: token,
		country: "ch",
		types: addresses ? "address,street,place,locality" : "place,locality",
		language: "en",
	};

	const search = async (query: string): Promise<PlaceResult[]> => {
		const { features } = await $fetch<{ features: Feature[] }>(
			`${GEOCODING}/forward`,
			{
				query: {
					...common,
					q: query,
					limit: 5,
					// Nearby places first
					proximity: `${FILTER_DEFAULT_PLACE.lng},${FILTER_DEFAULT_PLACE.lat}`,
				},
			},
		);
		return features.map(({ properties }) => ({
			name: properties.name,
			detail: properties.place_formatted ?? "",
			lng: properties.coordinates.longitude,
			lat: properties.coordinates.latitude,
		}));
	};

	// The town (or address) at a point, null when there is none
	const nameOf = async (point: MapPoint) => {
		const { features } = await $fetch<{ features: Feature[] }>(
			`${GEOCODING}/reverse`,
			{ query: { ...common, longitude: point.lng, latitude: point.lat } },
		);
		return features[0]?.properties.name ?? null;
	};

	return { search, nameOf };
};
