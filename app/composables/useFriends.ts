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
		() => dataKeys.friends(toValue(username)).url,
		{
			key: () => dataKeys.friends(toValue(username)).key,
			lazy,
			getCachedData: staleWhileRevalidate,
		},
	);
	return { friends, error };
};

// Users whose username contains the search (UserResult[]), each with the
// friendship. Searches once typing pauses (term) and only with at least
// USER_SEARCH_MIN characters (ready, see useSearchTerm), only in the browser.
// enabled: blocks every fetch while the term is too short
export const useUserSearch = (search: Ref<string>) => {
	const { term, ready } = useSearchTerm(search);
	// A new term refetches by itself (reactive query)
	const {
		data: users,
		pending,
		error,
	} = useFetch(dataKeys.userSearch.url, {
		key: dataKeys.userSearch.key,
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
// open again (staleWhileRevalidate).
// extraKeys: more to refresh with them (a block also changes the blocked
// list and the direct chats, useBlocks.ts)
export const refreshFriendships = (extraKeys: string[] = []) =>
	refreshNuxtData([
		...loadedUserKeys(),
		dataKeys.userSearch.key,
		dataKeys.publicProfile.key,
		dataKeys.notifications.key,
		dataKeys.notificationCount.key,
		...extraKeys,
	]);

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
