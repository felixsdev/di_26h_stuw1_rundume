// Google Maps directions to a point (the "Route" pills: activity meeting
// point, chat)
// Docs: https://developers.google.com/maps/documentation/urls/get-started
// Usage: directionsUrl({ lng, lat })

export const directionsUrl = ({ lat, lng }: MapPoint) =>
	`https://www.google.com/maps/dir/?api=1&destination=${lat}%2C${lng}`;
