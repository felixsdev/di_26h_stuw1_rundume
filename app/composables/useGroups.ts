// Wraps /api/groups (everything but the chat, that is useGroupChats and
// useGroupChat in useChat.ts), so pages don't need to know the URLs.
// Fetching and mutating are split, as in useActivities.ts.
// Lazy by default, see LoadOptions in useActivities.ts.
//
// Usage:
//   const { group, error, refresh } = await useGroup(() => route.params.slug);
//   const { groups, error } = await useDiscoverGroups();
//   const { groups, error } = await useMyGroups();
//   const { people, pending, error, ready, term } = useGroupInviteSearch(slug, search);
//   const { createGroup, updateGroup, saveGroupPhoto, deleteGroup, joinGroup,
//     leaveGroup, removeMember, makeOwner, invite, acceptInvite,
//     declineInvite } = useGroupActions();

// "group-…", not "groups-…": the discover list is "groups-discover", and a
// group's slug always ends in a random suffix
const groupKey = (slug: string) => `group-${slug}`;
const DISCOVER_KEY = "groups-discover";
const LIST_KEY = "chats-groups";
const INVITE_SEARCH_KEY = "group-invite-search";

// One group (GroupView): everything for members, else only what's needed to
// join (public, or invited to a private one). Pass a getter, so the data is
// refetched when the slug changes
export const useGroup = async (
	slug: MaybeRefOrGetter<string>,
	{ lazy = true }: LoadOptions = {},
) => {
	const {
		data: group,
		error,
		refresh,
	} = await useFetch<GroupView>(() => `/api/groups/${toValue(slug)}`, {
		key: () => groupKey(toValue(slug)),
		lazy,
		getCachedData: staleWhileRevalidate,
	});
	return { group, error, refresh };
};

// Public groups the user isn't in yet, newest first
export const useDiscoverGroups = async ({ lazy = true }: LoadOptions = {}) => {
	const { data: groups, error } = await useFetch("/api/groups/discover", {
		key: DISCOVER_KEY,
		lazy,
		getCachedData: staleWhileRevalidate,
	});
	return { groups, error };
};

// The groups the user is in, without the live updates of the Groups tab
// (useGroupChats shares the data): e.g. to pick one for a new activity
export const useMyGroups = async ({ lazy = true }: LoadOptions = {}) => {
	const { data: groups, error } = await useFetch("/api/groups", {
		key: LIST_KEY,
		lazy,
		getCachedData: staleWhileRevalidate,
	});
	return { groups, error };
};

// People to invite (GroupInviteCandidate[]): who matches the search, each
// with member / invited / none. Searches like useUserSearch (useSearchTerm),
// only in the browser. Only for members (403 otherwise)
export const useGroupInviteSearch = (
	slug: MaybeRefOrGetter<string>,
	search: Ref<string>,
) => {
	const { term, ready } = useSearchTerm(search);
	const {
		data: people,
		pending,
		error,
	} = useFetch(() => `/api/groups/${toValue(slug)}/invites`, {
		key: INVITE_SEARCH_KEY,
		query: { search: term },
		server: false,
		lazy: true,
		enabled: ready,
	});
	return { people, pending, error, ready, term };
};

// Uses $fetch instead of useFetch, since these run on user interaction.
// Errors are thrown; use apiErrorMessage() to display them.
// Each refreshes what the change touches, so the pages show it
export const useGroupActions = () => {
	const url = (slug: string): string => `/api/groups/${slug}`;
	const refreshGroup = (slug: string) => refreshNuxtData(groupKey(slug));
	// The group, the Groups tab and Discover (joined, left, renamed, …)
	const refreshAll = (slug: string) =>
		refreshNuxtData([groupKey(slug), LIST_KEY, DISCOVER_KEY]);

	// Returns { slug } of the new group
	const createGroup = async (values: GroupInput) => {
		const created = await $fetch("/api/groups", {
			method: "POST",
			body: values,
		});
		await refreshNuxtData(LIST_KEY);
		return created;
	};

	const updateGroup = async (slug: string, values: GroupInput) => {
		await $fetch(url(slug), { method: "PATCH", body: values });
		await refreshAll(slug);
	};

	// Uploads, removes or (undefined) keeps the photo
	const saveGroupPhoto = async (slug: string, change: PhotoChange) => {
		if (change === undefined) return;
		await (change
			? $fetch(`${url(slug)}/photo`, { method: "PUT", body: photoForm(change) })
			: $fetch(`${url(slug)}/photo`, { method: "DELETE" }));
		await refreshAll(slug);
	};

	// The group and its chat are dropped, not loaded again: that would be a
	// 404 (deleted, or a private group just left)
	const forgetGroup = async (slug: string) => {
		clearNuxtData([groupKey(slug), `group-chat-${slug}`]);
		await refreshNuxtData([LIST_KEY, DISCOVER_KEY]);
	};

	const deleteGroup = async (slug: string) => {
		await $fetch(url(slug), { method: "DELETE" });
		await forgetGroup(slug);
	};

	// A public group, or a private one with an open invite (accepted with it)
	const joinGroup = async (slug: string) => {
		await $fetch(`${url(slug)}/members`, { method: "POST" });
		await refreshAll(slug);
		await refreshNuxtData([NOTIFICATIONS_KEY, NOTIFICATION_COUNT_KEY]);
	};

	// username: the logged-in user's own (the owner can't leave). Refused
	// while they're in an upcoming activity of the group
	const leaveGroup = async (slug: string, username: string) => {
		await $fetch(`${url(slug)}/members/${encodeURIComponent(username)}`, {
			method: "DELETE",
		});
		await forgetGroup(slug);
	};

	// The owner removes someone (refused like leaving)
	const removeMember = async (slug: string, username: string) => {
		await $fetch(`${url(slug)}/members/${encodeURIComponent(username)}`, {
			method: "DELETE",
		});
		await refreshAll(slug);
	};

	const makeOwner = async (slug: string, username: string) => {
		await $fetch(`${url(slug)}/owner`, { method: "PUT", body: { username } });
		await refreshGroup(slug);
	};

	// Any member invites someone; the search shows them as invited
	const invite = async (slug: string, username: string) => {
		await $fetch(`${url(slug)}/invites`, {
			method: "POST",
			body: { username },
		});
		await refreshNuxtData(INVITE_SEARCH_KEY);
	};

	// From the notifications (id: the invite's). Accepting joins the group:
	// returns its slug
	const afterInviteAnswer = () =>
		refreshNuxtData([
			NOTIFICATIONS_KEY,
			NOTIFICATION_COUNT_KEY,
			LIST_KEY,
			DISCOVER_KEY,
		]);
	const acceptInvite = async (id: string) => {
		const { slug } = await $fetch(`/api/invites/${id}/accept`, {
			method: "POST",
		});
		await afterInviteAnswer();
		await refreshGroup(slug);
		return slug;
	};
	const declineInvite = async (id: string) => {
		await $fetch(`/api/invites/${id}/decline`, { method: "POST" });
		await afterInviteAnswer();
	};

	return {
		createGroup,
		updateGroup,
		saveGroupPhoto,
		deleteGroup,
		joinGroup,
		leaveGroup,
		removeMember,
		makeOwner,
		invite,
		acceptInvite,
		declineInvite,
	};
};
