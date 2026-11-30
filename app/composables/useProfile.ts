// Wraps /api/profile for the logged-in user, so pages don't need to know the URL.
// Fetching and mutating are split, as in useActivities.ts.
// The login cookie goes along, so the API knows the user.
// Explicit key, so updateProfile can refresh it (see useActivities.ts).
// staleWhileRevalidate: a page seen before opens right away with its last data.
// Lazy by default, see LoadOptions in useActivities.ts.
//
// Usage:
//   const { profile, error } = await useProfile();
//   const { profile, error } = await useProfile({ lazy: false });
//   const { profile, refresh } = await useProfile({ immediate: !!user.value });
//   const { profile, error } = await usePublicProfile();
//   const { profile, error } = await useUserProfile(() => route.params.username);
//   const { updateProfile, saveProfilePhoto, deleteAccount } = useProfileActions();
//   const likes = ref(likesToEdit(profile.value));
//   const likeIcons = ref(likeIconsToEdit(profile.value));

const PROFILE_KEY = "profile";
const PUBLIC_PROFILE_KEY = "public-profile";

// immediate: false loads nothing yet (logged out); refresh() loads it once
// there is a user (/onboarding, after the signup code)
export const useProfile = async ({
	lazy = true,
	immediate = true,
}: LoadOptions & { immediate?: boolean } = {}) => {
	const {
		data: profile,
		error,
		refresh,
	} = await useFetch("/api/profile", {
		key: PROFILE_KEY,
		lazy,
		immediate,
		getCachedData: staleWhileRevalidate,
	});
	return { profile, error, refresh };
};

// The logged-in user's own profile as others see it (for /profile)
export const usePublicProfile = async ({ lazy = true }: LoadOptions = {}) => {
	const { data: profile, error } = await useFetch("/api/profile/public", {
		key: PUBLIC_PROFILE_KEY,
		lazy,
		getCachedData: staleWhileRevalidate,
	});
	return { profile, error };
};

// Public profile of any user. Only for logged-in users.
// Pass a getter, so the data is refetched when the username changes
export const useUserProfile = async (
	username: MaybeRefOrGetter<string>,
	{ lazy = true }: LoadOptions = {},
) => {
	const { data: profile, error } = await useFetch(
		() => `/api/users/${encodeURIComponent(toValue(username))}`,
		{
			key: () => `user-${toValue(username)}`,
			lazy,
			getCachedData: staleWhileRevalidate,
		},
	);
	return { profile, error };
};

// After a change: the own profile and public profile load again, public
// profiles seen before are dropped (one may be the user's own)
const refreshProfiles = async () => {
	clearNuxtData((key) => key.startsWith("user-"));
	await refreshNuxtData([PROFILE_KEY, PUBLIC_PROFILE_KEY]);
};

// Uses $fetch instead of useFetch, since these run on user interaction.
// Errors are thrown; use apiErrorMessage() to display them
export const useProfileActions = () => {
	const { user, signOut } = useAuth();
	// Sends the login cookie during SSR too (plain $fetch only does in the
	// browser), so needsOnboarding works in the middleware
	const requestFetch = useRequestFetch();
	// Id of the user known to be onboarded, so the middleware only asks the API
	// until the username is saved. An id instead of true, so it doesn't carry
	// over to the next user who signs in. A cookie, not useState, so it also
	// survives full page loads and SSR skips the API call. It only guards the
	// UI (like the middleware), so a changed cookie can't do any harm.
	// Docs: https://nuxt.com/docs/4.x/api/composables/use-cookie
	const onboardedUser = useCookie<string | null>("onboarded-user", {
		default: () => null,
		maxAge: 60 * 60 * 24 * 365,
		sameSite: "lax",
	});

	// Only the fields given are changed. Refreshes the loaded profile, so the
	// profile page shows the new values. Public profiles seen before are
	// dropped (one may be the user's own), so they load fresh next time
	const updateProfile = async (changes: Partial<Omit<Profile, "photo">>) => {
		await $fetch("/api/profile", { method: "PATCH", body: changes });
		if (changes.username) onboardedUser.value = user.value?.sub ?? null;
		await refreshProfiles();
	};

	// Uploads, removes or (undefined) keeps the profile photo, then refreshes
	// like updateProfile
	const saveProfilePhoto = async (change: PhotoChange) => {
		if (change === undefined) return;
		await (change
			? $fetch("/api/profile/photo", { method: "PUT", body: photoForm(change) })
			: $fetch("/api/profile/photo", { method: "DELETE" }));
		await refreshProfiles();
	};

	// True until the logged-in user has saved a username on /onboarding (the
	// only required step, everything after it can be skipped).
	// Used by app/middleware/onboarding.global.ts
	const needsOnboarding = async () => {
		const id = user.value?.sub;
		if (!id || onboardedUser.value === id) return false;
		const profile = await requestFetch("/api/profile");
		if (!profile.username) return true;
		onboardedUser.value = id;
		return false;
	};

	const deleteAccount = async () => {
		await $fetch("/api/profile", { method: "DELETE" });
		// The user no longer exists, so only the local session needs to be cleared
		await signOut();
	};

	return { updateProfile, saveProfilePhoto, needsOnboarding, deleteAccount };
};

// Starting value of the likes fields: a copy of the saved likes, or
// LIKES_COUNT empty fields before onboarding
export const likesToEdit = (profile: Profile | null | undefined) =>
	profile?.likes.length
		? [...profile.likes]
		: Array<string>(LIKES_COUNT).fill("");

// Starting value of the like icon pickers: a copy of the saved icons, or
// LIKES_COUNT empty picks (before onboarding, or saved before icons existed)
export const likeIconsToEdit = (profile: Profile | null | undefined) =>
	profile?.like_icons.length
		? [...profile.like_icons]
		: Array<string>(LIKES_COUNT).fill("");
