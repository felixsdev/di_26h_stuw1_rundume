// Wraps /api/profile for the logged-in user, so pages don't need to know the URL.
// Fetching and mutating are split, as in useActivities.ts.
// The login cookie goes along, so the API knows the user.
//
// Usage:
//   const { profile, error } = await useProfile();
//   const { profile, error } = await useUserProfile(() => route.params.username);
//   const { updateUsername, deleteAccount } = useProfileActions();

export const useProfile = async () => {
	const { data: profile, error } = await useFetch("/api/profile");
	return { profile, error };
};

// Public profile of another user (username and likes). Only for logged-in users.
// Pass a getter, so the data is refetched when the username changes
export const useUserProfile = async (username: MaybeRefOrGetter<string>) => {
	const { data: profile, error } = await useFetch(
		() => `/api/users/${encodeURIComponent(toValue(username))}`,
		{ key: () => `user-${toValue(username)}` },
	);
	return { profile, error };
};

// Uses $fetch instead of useFetch, since these run on user interaction.
// Errors are thrown; use apiErrorMessage() to display them
export const useProfileActions = () => {
	const { signOut } = useAuth();

	const updateUsername = (username: string) =>
		$fetch("/api/profile", { method: "PATCH", body: { username } });

	const deleteAccount = async () => {
		await $fetch("/api/profile", { method: "DELETE" });
		// The user no longer exists, so only the local session needs to be cleared
		await signOut();
	};

	return { updateUsername, deleteAccount };
};
