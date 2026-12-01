// Friend types shared by the API (server/api) and the pages

// How the logged-in user stands with someone: no friendship, they asked
// (outgoing), the other one asked (incoming), or friends
export type FriendshipStatus = "none" | "outgoing" | "incoming" | "friends";

// A friend in a list: GET /api/users/:username/friends.
// photo: profile photo URL, null = letter avatar
export type Friend = {
	username: string;
	photo: string | null;
};

// A search result: GET /api/users?search=
export type UserResult = Friend & {
	friendship: FriendshipStatus;
};
