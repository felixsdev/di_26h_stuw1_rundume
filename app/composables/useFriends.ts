// Wraps /api/friends and the friends lists, so pages don't need to know the URLs.
// Fetching and mutating are split, as in useActivities.ts.
// Lazy by default, see LoadOptions in useActivities.ts.
//
// Usage:
//   const { friends, error } = await useFriends(() => route.params.username);
//   const { users, pending, error, ready } = useUserSearch(search);
//   const { addFriend, acceptFriend, removeFriend } = useFriendActions();

// Friends of any user (UserSummary[], by name). Only for logged-in users.
// Pass a getter, so the data is refetched when the username changes
export const useFriends = async (
	username: MaybeRefOrGetter<string>,
	{ lazy = true }: LoadOptions = {},
) => {
	const { data: friends, error } = await useFetch(
		() => `/api/users/${encodeURIComponent(toValue(username))}/friends`,
		{
			key: () => `friends-${toValue(username)}`,
			lazy,
			getCachedData: staleWhileRevalidate,
		},
	);
	return { friends, error };
};

// Waits this long after the last key press before it searches
const SEARCH_DELAY = 300;

// "users-", not "user-": a profile's key is `user-${username}`, and someone
// may be called "search"
const USER_SEARCH_KEY = "users-search";

// Users whose username contains the search (UserResult[]), each with the
// friendship. Searches once typing pauses (term) and only with at least
// USER_SEARCH_MIN characters (ready), only in the browser.
// enabled: blocks every fetch while the term is too short
export const useUserSearch = (search: Ref<string>) => {
	const term = ref(search.value.trim());
	let timer: ReturnType<typeof setTimeout> | undefined;
	watch(search, (value) => {
		clearTimeout(timer);
		timer = setTimeout(() => (term.value = value.trim()), SEARCH_DELAY);
	});
	onScopeDispose(() => clearTimeout(timer));

	const ready = computed(() => term.value.length >= USER_SEARCH_MIN);
	// A new term refetches by itself (reactive query)
	const {
		data: users,
		pending,
		error,
	} = useFetch("/api/users", {
		key: USER_SEARCH_KEY,
		query: { search: term },
		server: false,
		lazy: true,
		enabled: ready,
	});

	return { users, pending, error, ready, term };
};

// After a change: every loaded profile, friends list and the search show the
// new state, and the bell its new count (an accepted request is gone).
// Refreshes what is on screen; data of pages seen before refreshes when they
// open again (staleWhileRevalidate)
const refreshFriendships = () => {
	const keys = Object.keys(useNuxtApp().payload.data).filter(
		(key) => key.startsWith("user-") || key.startsWith("friends-"),
	);
	return refreshNuxtData([
		...keys,
		USER_SEARCH_KEY,
		"public-profile",
		NOTIFICATIONS_KEY,
		NOTIFICATION_COUNT_KEY,
	]);
};

// Uses $fetch instead of useFetch, since these run on user interaction.
// Errors are thrown; use apiErrorMessage() to display them
export const useFriendActions = () => {
	const url = (username: string) =>
		`/api/friends/${encodeURIComponent(username)}`;

	// Asks them, or accepts when they already asked
	const addFriend = async (username: string) => {
		await $fetch(url(username), { method: "POST" });
		await refreshFriendships();
	};

	const acceptFriend = async (username: string) => {
		await $fetch(`${url(username)}/accept`, { method: "POST" });
		await refreshFriendships();
	};

	// Declines their request, takes back the own one or ends the friendship
	const removeFriend = async (username: string) => {
		await $fetch(url(username), { method: "DELETE" });
		await refreshFriendships();
	};

	return { addFriend, acceptFriend, removeFriend };
};
