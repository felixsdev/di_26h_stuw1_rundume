// Distance between two points on the earth in km (haversine formula), for the
// location filter. Precise enough for a radius of a few km
// Docs: https://en.wikipedia.org/wiki/Haversine_formula

const EARTH_RADIUS_KM = 6371;

const radians = (degrees: number) => (degrees * Math.PI) / 180;

export const distanceKm = (a: MapPoint, b: MapPoint) => {
	const dLat = radians(b.lat - a.lat);
	const dLng = radians(b.lng - a.lng);
	const h =
		Math.sin(dLat / 2) ** 2 +
		Math.cos(radians(a.lat)) *
			Math.cos(radians(b.lat)) *
			Math.sin(dLng / 2) ** 2;
	return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
};

// Ring of points `radius` km around `center`, as [lng, lat] pairs (first =
// last, as GeoJSON polygons need), for the radius circle on the map. Flat
// approximation: one degree of latitude is the same length everywhere, one
// of longitude shrinks with cos(lat). Fine for a few km
export const circleRing = (center: MapPoint, radius: number, steps = 64) => {
	const dLat = (radius / EARTH_RADIUS_KM) * (180 / Math.PI);
	const dLng = dLat / Math.cos(radians(center.lat));
	return Array.from({ length: steps + 1 }, (_, index) => {
		const angle = (index / steps) * 2 * Math.PI;
		return [
			center.lng + dLng * Math.cos(angle),
			center.lat + dLat * Math.sin(angle),
		] as [number, number];
	});
};
