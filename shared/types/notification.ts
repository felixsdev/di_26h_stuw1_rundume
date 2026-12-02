// Notifications (the bell in the header, /notifications): GET /api/notifications.
// Read live from friendships and activity_participants, nothing is stored for
// them (only the removed ones, in notification_dismissals). unread: newer
// than the last visit to /notifications

import type { UserSummary } from "#shared/types/profile";

// The activity a join notification is about, with its cover (ActivityCover)
export type NotificationActivity = {
	slug: string;
	name: string;
	photo: string | null;
	icon: string | null;
};

type Base = {
	// "<type>:<row id>", see shared/utils/notificationKey.ts
	key: string;
	// When it happened (request sent or answered)
	at: string;
	unread: boolean;
};

export type NotificationItem = Base &
	// Open requests: answered right in the list
	(
		| { type: "friend_request"; user: UserSummary }
		| {
				type: "join_request";
				// Row id in activity_participants, for accept and decline
				id: string;
				user: UserSummary;
				activity: NotificationActivity;
				message: string | null;
		  }
		// Answers to the logged-in user's own requests
		| { type: "friend_accepted"; user: UserSummary }
		| { type: "join_accepted"; activity: NotificationActivity }
		| {
				type: "join_declined";
				activity: NotificationActivity;
				message: string | null;
		  }
	);
