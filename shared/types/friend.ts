// Friend types shared by the API (server/api) and the pages

import type { UserSummary } from "#shared/types/profile";

// How the logged-in user stands with someone: no friendship, they asked
// (outgoing), the other one asked (incoming), or friends
export type FriendshipStatus = "none" | "outgoing" | "incoming" | "friends";

// A search result: GET /api/users?search=
export type UserResult = UserSummary & {
	friendship: FriendshipStatus;
};
