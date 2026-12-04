// The device's location, through the browser (it asks the user first).
// permission: what the browser says right now ("prompt" until asked,
// "granted", "denied"; "unsupported" without geolocation), kept up to date
// while the page is open. Only known in the browser, "prompt" on the server.
// locate(): asks (if needed) and resolves with the place, named after its
// town; throws with a message to show when it can't.
// Docs: https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/getCurrentPosition
//       https://developer.mozilla.org/en-US/docs/Web/API/Permissions/query
//
// Usage:
//   const { permission, locate } = useDeviceLocation();
//   const place = await locate(); // { name: "Kriens", lng, lat }

type LocationPermission = PermissionState | "unsupported";

export const useDeviceLocation = () => {
	const permission = ref<LocationPermission>("prompt");
	const { nameOf } = usePlaceSearch();
	const { t } = useNuxtApp().$i18n;

	let status: PermissionStatus | undefined;
	const sync = () => {
		if (status) permission.value = status.state;
	};
	onMounted(async () => {
		if (!("geolocation" in navigator)) {
			permission.value = "unsupported";
			return;
		}
		// Older browsers have no Permissions API: stays "prompt"
		status = await navigator.permissions
			?.query({ name: "geolocation" })
			.catch(() => undefined);
		sync();
		status?.addEventListener("change", sync);
	});
	onBeforeUnmount(() => status?.removeEventListener("change", sync));

	const locate = () =>
		new Promise<FilterPlace>((resolve, reject) => {
			if (!("geolocation" in navigator)) {
				reject(new Error(t("errors.locationUnsupported")));
				return;
			}
			navigator.geolocation.getCurrentPosition(
				async ({ coords }) => {
					permission.value = "granted";
					const point = { lng: coords.longitude, lat: coords.latitude };
					const name = await nameOf(point).catch(() => null);
					resolve({ name: name ?? t("filter.myLocation"), ...point });
				},
				(error) => {
					if (error.code === error.PERMISSION_DENIED) {
						permission.value = "denied";
						reject(new Error(t("errors.locationDenied")));
					} else {
						reject(new Error(t("errors.locationFailed")));
					}
				},
				{ timeout: 10000 },
			);
		});

	return { permission, locate };
};
