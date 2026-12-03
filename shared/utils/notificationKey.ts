// A notification's id: its type and the row it comes from (friendships,
// activity_participants or group_invites), e.g. "join_accepted:<uuid>". Stored in
// notification_dismissals when it is removed (DELETE /api/notifications/:key).
// A new request is a new row, so it shows up again
// Usage: notificationKey("friend_request", row.id); isNotificationKey(param)

const NOTIFICATION_TYPES = [
	"friend_request",
	"join_request",
	"friend_accepted",
	"join_accepted",
	"join_declined",
	"group_invite",
	"group_invite_accepted",
] as const;

const KEY_PATTERN = new RegExp(
	`^(${NOTIFICATION_TYPES.join("|")}):[0-9a-f-]{36}$`,
);

export const notificationKey = (type: string, rowId: string) =>
	`${type}:${rowId}`;

export const isNotificationKey = (value: unknown): value is string =>
	typeof value === "string" && KEY_PATTERN.test(value);
