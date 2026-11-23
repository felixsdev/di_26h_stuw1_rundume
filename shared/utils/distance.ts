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
