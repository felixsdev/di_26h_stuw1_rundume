// Columns of a chat message with its author, and how it leaves the server
// (ChatMessage: the username and photo URL, no user id or photo key)
// Usage: .select(CHAT_MESSAGE_COLUMNS) … rows.map(toChatMessage)

export const CHAT_MESSAGE_COLUMNS =
	"id, body, created_at, profiles(username, photo_path)" as const;

export const toChatMessage = (row: {
	id: string;
	body: string;
	created_at: string;
	profiles: { username: string; photo_path: string | null };
}): ChatMessage => ({
	id: row.id,
	body: row.body,
	createdAt: row.created_at,
	username: row.profiles.username,
	photo: photoUrl(row.profiles.photo_path),
});
