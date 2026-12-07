// The keys under which useFetch keeps the API data (payload.data), and the
// GET URL that goes with each. The only place they are written down: the
// composables load and refresh with them, app/plugins/prefetch.client.ts
// preloads with them. A key holds the same data wherever it's used.
// URLs are `as const`, so useFetch still knows the response type.
// Docs: https://nuxt.com/docs/4.x/api/composables/use-fetch
//
// Keys never collide:
// - "user-<name>" is a profile, "users-search" the search: "users-", so
//   nobody called "search" clashes with it
// - "direct-<name>" is a direct chat, the list is "chats-direct", so nobody
//   called "chats" clashes with it
// - "group-<slug>" is a group, the discover list "groups-discover"; a group's
//   slug always ends in a random suffix
//
// Usage:
//   useFetch(dataKeys.calendar.url, { key: dataKeys.calendar.key })
//   const { key, url } = dataKeys.activity(slug);
//   refreshNuxtData(dataKeys.notifications.key);

export const dataKeys = {
	activityMap: { key: "activity-map", url: "/api/activities/map" },
	calendar: { key: "calendar", url: "/api/calendar" },
	// The calendar's Past tab: the same URL with ?past=1 (usePastCalendar)
	calendarPast: { key: "calendar-past", url: "/api/calendar" },
	activity: (slug: string) => ({
		key: `activity-${slug}`,
		url: `/api/activities/${slug}` as const,
	}),

	categories: { key: "categories", url: "/api/categories" },
	category: (slug: string) => ({
		key: `category-${slug}`,
		url: `/api/categories/${slug}` as const,
	}),

	chats: { key: "chats", url: "/api/chats" },
	chat: (slug: string) => ({
		key: `chat-${slug}`,
		url: `/api/chats/${slug}` as const,
	}),
	directChats: { key: "chats-direct", url: "/api/direct" },
	directChat: (username: string) => ({
		key: `direct-${username}`,
		url: `/api/direct/${encodeURIComponent(username)}` as const,
	}),

	// The groups tab (useGroupChats) and the group picker (useMyGroups)
	groupChats: { key: "chats-groups", url: "/api/groups" },
	groupChat: (slug: string) => ({
		key: `group-chat-${slug}`,
		url: `/api/groups/${slug}/messages` as const,
	}),
	group: (slug: string) => ({
		key: `group-${slug}`,
		url: `/api/groups/${slug}` as const,
	}),
	groupsDiscover: { key: "groups-discover", url: "/api/groups/discover" },
	groupInviteSearch: "group-invite-search",

	profile: { key: "profile", url: "/api/profile" },
	publicProfile: { key: "public-profile", url: "/api/profile/public" },
	user: (username: string) => ({
		key: `user-${username}`,
		url: `/api/users/${encodeURIComponent(username)}` as const,
	}),
	friends: (username: string) => ({
		key: `friends-${username}`,
		url: `/api/users/${encodeURIComponent(username)}/friends` as const,
	}),
	userSearch: { key: "users-search", url: "/api/users" },
	blocks: { key: "blocks", url: "/api/blocks" },

	notifications: { key: "notifications", url: "/api/notifications" },
	notificationCount: {
		key: "notification-count",
		url: "/api/notifications/count",
	},
} as const;

// Keys of every loaded profile ("user-…") and friends list ("friends-…")
export const loadedUserKeys = () =>
	Object.keys(useNuxtApp().payload.data).filter(
		(key) => key.startsWith("user-") || key.startsWith("friends-"),
	);
