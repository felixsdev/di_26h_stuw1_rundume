// Chat types shared by the API (server/api/chats) and the pages

import type { Tables } from "#shared/types/database.types";
import type { MapPoint } from "#shared/types/map";

// One message. Also the payload of the Realtime broadcast, so no user id
export type ChatMessage = {
	id: string;
	body: string;
	createdAt: string;
	username: string;
	// Profile photo URL, null = letter avatar
	photo: string | null;
};

// id: for the Realtime topic (chatTopic)
type ChatActivity = Pick<
	Tables<"activities">,
	"id" | "slug" | "name" | "icon"
> & {
	photo: string | null;
	// When the chat is deleted (chatExpiresAt)
	expiresAt: string;
};

// A chat in the Chats list: GET /api/chats
export type ChatSummary = ChatActivity & {
	startsAt: string;
	// Accepted participants (the creator included)
	participantCount: number;
	lastMessage: Pick<ChatMessage, "body" | "username" | "createdAt"> | null;
};

// A chat with its latest messages, oldest first: GET /api/chats/:slug
export type ChatDetail = {
	activity: ChatActivity & {
		startsAt: string;
		// Accepted participants (the creator included)
		participantCount: number;
		// The meeting point on the map, null = none
		point: MapPoint | null;
	};
	// The logged-in user's username, to tell own messages apart
	me: string;
	// When the user joined (or created the activity): a note in the chat
	joinedAt: string;
	isOwner: boolean;
	messages: ChatMessage[];
};

// The other person in a direct chat (from the viewer's side)
export type DirectPartner = { username: string; photo: string | null };

// A direct chat in the Chats list: GET /api/direct
export type DirectChatSummary = {
	partner: DirectPartner;
	lastMessage: Pick<ChatMessage, "body" | "username" | "createdAt">;
};

// A direct chat with its latest messages, oldest first: GET /api/direct/:username.
// No messages yet: the chat starts with the first one
export type DirectChatDetail = {
	partner: DirectPartner;
	// The logged-in user's username, to tell own messages apart
	me: string;
	messages: ChatMessage[];
};

// Payload of the Realtime broadcast on a user's direct topic (directTopic):
// a new message in one of their direct chats, partner from their side
export type DirectBroadcast = { partner: DirectPartner; message: ChatMessage };
