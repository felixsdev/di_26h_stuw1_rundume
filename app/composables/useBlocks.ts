// Wraps /api/blocks, so pages don't need to know the URLs. A block works both
// ways (server/utils/blocks.ts): no messages, friend requests or invites, and
// neither finds the other in the search or the direct chats.
// Fetching and mutating are split, as in useFriends.ts.
//
// Usage:
//   const { blocked, error } = await useBlockedUsers();
//   const { block, unblock } = useBlockActions();

const BLOCKS_KEY = "blocks";

// The people the logged-in user blocked (UserSummary[], by name)
export const useBlockedUsers = async ({ lazy = true }: LoadOptions = {}) => {
	const { data: blocked, error } = await useFetch("/api/blocks", {
		key: BLOCKS_KEY,
		lazy,
		getCachedData: staleWhileRevalidate,
	});
	return { blocked, error };
};

// After a change: profiles, friends lists, the search, the direct chats and
// the notifications show the new state (a block ends friendships, requests
// and invites between the two). Data of pages seen before refreshes when
// they open again (staleWhileRevalidate)
const refreshAfterBlock = () => {
	const keys = Object.keys(useNuxtApp().payload.data).filter(
		(key) => key.startsWith("user-") || key.startsWith("friends-"),
	);
	return refreshNuxtData([
		...keys,
		BLOCKS_KEY,
		USER_SEARCH_KEY,
		"chats-direct",
		"public-profile",
		NOTIFICATIONS_KEY,
		NOTIFICATION_COUNT_KEY,
	]);
};

// Uses $fetch instead of useFetch, since these run on user interaction.
// Errors are thrown; use apiErrorMessage() to display them
export const useBlockActions = () => {
	const url = (username: string) =>
		`/api/blocks/${encodeURIComponent(username)}`;

	const block = async (username: string) => {
		await $fetch(url(username), { method: "POST" });
		await refreshAfterBlock();
	};

	const unblock = async (username: string) => {
		await $fetch(url(username), { method: "DELETE" });
		await refreshAfterBlock();
	};

	return { block, unblock };
};
