// Wraps /api/requests, so pages don't need to know the URLs.
// Fetching and mutating are split, as in useActivities.ts.
// The login cookie goes along, so the API knows the user.
//
// Usage:
//   const { requests, error, refresh } = await useRequests();
//   const { accept, decline } = useRequestActions();

// incoming: open requests on the user's activities, outgoing: the user's own
export const useRequests = async () => {
	const { data: requests, error, refresh } = await useFetch("/api/requests");
	return { requests, error, refresh };
};

// Uses $fetch instead of useFetch, since these run on user interaction.
// Errors are thrown; use apiErrorMessage() to display them
export const useRequestActions = () => {
	const accept = (id: string) =>
		$fetch(`/api/requests/${id}/accept`, { method: "POST" });

	const decline = (id: string) =>
		$fetch(`/api/requests/${id}/decline`, { method: "POST" });

	return { accept, decline };
};
