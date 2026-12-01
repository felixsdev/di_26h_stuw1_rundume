// Links to a user's pages. The username is encoded, since it can contain
// letters like "é" (USERNAME_CHARACTERS)
// Usage:
//   userUrl("anna") → "/users/anna"
//   `${userUrl("anna")}/friends` → "/users/anna/friends"
//   directChatUrl("anna") → "/chats/direct/anna"

export const userUrl = (username: string) =>
	`/users/${encodeURIComponent(username)}`;

export const directChatUrl = (username: string) =>
	`/chats/direct/${encodeURIComponent(username)}`;
