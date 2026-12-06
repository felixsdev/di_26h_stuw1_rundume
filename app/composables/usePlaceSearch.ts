// Finds places with the Mapbox Geocoding API, the same token as the map.
// Towns and villages in Switzerland (location filter, FilterChips), with
// `{ addresses: true }` also streets and addresses (activity location,
// ActivityLocationField). Names in the app's language. No POIs: v6 doesn't
// have them. Results are only shown, never stored (Mapbox terms: temporary
// results). Errors are thrown.
// Docs: https://docs.mapbox.com/api/search/geocoding/
//
// Usage:
//   const { search, nameOf } = usePlaceSearch();
//   const places = await search("Kriens");
//   const name = await nameOf({ lng, lat }); // "Kriens", or null
//   const place = await placeAt({ lng, lat }); // { name, detail }, or null
//   const { search } = usePlaceSearch({ addresses: true });
//   const { query, results, searchError } = usePlaceQuery(); // a search field
//   const { place } = usePlaceAt(() => props.point); // { name, detail } | null

const GEOCODING = "https://api.mapbox.com/search/geocode/v6";

type Feature = {
	properties: {
		name: string;
		place_formatted?: string;
		coordinates: { longitude: number; latitude: number };
	};
};

export const usePlaceSearch = ({ addresses = false } = {}) => {
	const { locale } = useNuxtApp().$i18n;
	const token = useRuntimeConfig().public.mapboxToken;
	// Read on each request: names in the app's language ("de", "en")
	const common = () => ({
		access_token: token,
		country: "ch",
		types: addresses ? "address,street,place,locality" : "place,locality",
		language: locale.value,
	});

	const search = async (query: string): Promise<PlaceResult[]> => {
		const { features } = await $fetch<{ features: Feature[] }>(
			`${GEOCODING}/forward`,
			{
				query: {
					...common(),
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

	// The place at a point: its name (town or address) and the line below it
	// (e.g. "6003 Lucerne, Switzerland"), null when there is none
	const placeAt = async (point: MapPoint) => {
		const { features } = await $fetch<{ features: Feature[] }>(
			`${GEOCODING}/reverse`,
			{ query: { ...common(), longitude: point.lng, latitude: point.lat } },
		);
		const properties = features[0]?.properties;
		return properties
			? { name: properties.name, detail: properties.place_formatted ?? "" }
			: null;
	};

	// Only the name of the place at a point, null when there is none
	const nameOf = async (point: MapPoint) =>
		(await placeAt(point))?.name ?? null;

	return { search, nameOf, placeAt };
};

// The place at a point (name and the line below it), looked up once in the
// browser, null until then, without a point, or when there is none or the
// lookup failed. Shared by every component showing the same point.
// Pass a getter, so a new point looks up again (the key follows it).
// Used by ActivityMeetingPoint, ActivityPreview and the activity chat
// Usage: const { place } = usePlaceAt(() => props.point);
export const usePlaceAt = (point: MaybeRefOrGetter<MapPoint | null>) => {
	const { placeAt } = usePlaceSearch({ addresses: true });
	// The language is in the key, so a switch looks the names up again
	const { locale } = useNuxtApp().$i18n;
	const { data: place } = useAsyncData(
		() => {
			const at = toValue(point);
			return at ? `place-${locale.value}-${at.lng},${at.lat}` : "place-none";
		},
		() => {
			const at = toValue(point);
			return at ? placeAt(at).catch(() => null) : Promise.resolve(null);
		},
		{ server: false, lazy: true },
	);
	return { place };
};

// Results for a search field: searches 300 ms after the last key, from 2
// letters on. Only the newest answer counts, an older one arriving late is
// dropped. Used by FilterChips and ActivityLocationField
export const usePlaceQuery = (options: { addresses?: boolean } = {}) => {
	const { search } = usePlaceSearch(options);
	const { t } = useNuxtApp().$i18n;
	const query = ref("");
	const results = ref<PlaceResult[]>([]);
	const searchError = ref("");

	let timer: ReturnType<typeof setTimeout> | undefined;
	let latest = 0;
	watch(query, (text) => {
		clearTimeout(timer);
		searchError.value = "";
		if (text.trim().length < 2) {
			results.value = [];
			return;
		}
		timer = setTimeout(async () => {
			const request = ++latest;
			try {
				const found = await search(text.trim());
				if (request === latest) results.value = found;
			} catch {
				if (request === latest) searchError.value = t("errors.searchFailed");
			}
		}, 300);
	});
	onScopeDispose(() => clearTimeout(timer));

	return { query, results, searchError };
};
