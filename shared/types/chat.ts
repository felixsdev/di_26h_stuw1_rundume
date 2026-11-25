// Chat types shared by the API (server/api/chats) and the pages

import type { Tables } from "#shared/types/database.types";

// One message. Also the payload of the Realtime broadcast, so no user id
export type ChatMessage = {
	id: string;
	body: string;
	createdAt: string;
	username: string;
	// Profile photo URL, null = letter avatar
	photo: string | null;
};

type ChatActivity = Pick<Tables<"activities">, "slug" | "name" | "icon"> & {
	photo: string | null;
	// When the chat is deleted (chatExpiresAt)
	expiresAt: string;
};

// A chat in the Community list: GET /api/chats
export type ChatSummary = ChatActivity & {
	lastMessage: Pick<ChatMessage, "body" | "username" | "createdAt"> | null;
};

// A chat with its latest messages, oldest first: GET /api/chats/:slug
export type ChatDetail = {
	// id: for the Realtime topic (chatTopic)
	activity: ChatActivity & Pick<Tables<"activities">, "id">;
	// The logged-in user's username, to tell own messages apart
	me: string;
	messages: ChatMessage[];
};
