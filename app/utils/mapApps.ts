// Directions to a point in each maps app (the "Route" popup: activity meeting
// point, chat). On the phone the link opens the app if it is installed,
// else its website.
// Docs: https://developer.apple.com/documentation/mapkit/unified-map-urls
//       https://developers.google.com/maps/documentation/urls/get-started
//       https://developers.google.com/waze/deeplinks
// Usage: mapApps({ lng, lat })

export const mapApps = ({ lat, lng }: MapPoint) => {
	const at = `${lat}%2C${lng}`;
	return [
		{
			name: "Apple Maps",
			url: `https://maps.apple.com/directions?destination=${at}`,
		},
		{
			name: "Google Maps",
			url: `https://www.google.com/maps/dir/?api=1&destination=${at}`,
		},
		{ name: "Waze", url: `https://waze.com/ul?ll=${at}&navigate=yes` },
	];
};
