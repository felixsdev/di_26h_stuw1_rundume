// Wraps /api/blocks, so pages don't need to know the URLs. A block works both
// ways (server/utils/blocks.ts): no messages, friend requests or invites, and
// neither finds the other in the search or the direct chats.
// Fetching and mutating are split, as in useFriends.ts.
//
// Usage:
//   const { blocked, error } = await useBlockedUsers();
//   const { block, unblock } = useBlockActions();

// The people the logged-in user blocked (UserSummary[], by name)
export const useBlockedUsers = async ({ lazy = true }: LoadOptions = {}) => {
	const { data: blocked, error } = await useFetch(dataKeys.blocks.url, {
		key: dataKeys.blocks.key,
		lazy,
		getCachedData: staleWhileRevalidate,
	});
	return { blocked, error };
};

// After a change: what a friendship change refreshes (a block ends
// friendships, requests and invites between the two), plus the blocked list
// and the direct chats
const refreshAfterBlock = () =>
	refreshFriendships([dataKeys.blocks.key, dataKeys.directChats.key]);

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
