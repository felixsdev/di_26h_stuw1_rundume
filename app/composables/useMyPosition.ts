// The device's position, followed live, for the "you are here" dot on a map.
// Only once the user has allowed location (onboarding or the location filter):
// it never asks by itself, so null until allowed and while unknown.
// Stops while the page is hidden in keep-alive (another tab open) and after
// it unmounts, so it doesn't drain the battery in the background.
// Docs: https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/watchPosition
//
// Usage:
//   const position = useMyPosition(); // Ref<MapPoint | null>

export const useMyPosition = () => {
	const position = ref<MapPoint | null>(null);
	const { permission } = useDeviceLocation();

	let watchId: number | null = null;
	let active = false;

	const stop = () => {
		if (watchId !== null) navigator.geolocation.clearWatch(watchId);
		watchId = null;
	};
	const start = () => {
		if (!active || watchId !== null || permission.value !== "granted") return;
		watchId = navigator.geolocation.watchPosition(
			({ coords }) => {
				position.value = { lng: coords.longitude, lat: coords.latitude };
			},
			// Denied later or no fix: no dot rather than an old one
			() => {
				position.value = null;
			},
			{ maximumAge: 30000 },
		);
	};

	watch(permission, (state) => {
		if (state === "granted") start();
		else {
			stop();
			position.value = null;
		}
	});

	// onActivated also runs on the first mount inside keep-alive
	onMounted(() => {
		active = true;
		start();
	});
	onActivated(() => {
		active = true;
		start();
	});
	onDeactivated(() => {
		active = false;
		stop();
	});
	onBeforeUnmount(() => {
		active = false;
		stop();
	});

	return position;
};
