// Participant types shared by the API (server/api) and the pages

// Someone in the participant list of an activity: its creator, who joined,
// and (only the owner sees these) who asked to join
export type Participant = {
	// Row id in activity_participants: used to accept, decline or remove
	id: string;
	username: string;
	// Profile photo URL, null = letter avatar
	photo: string | null;
	status: "owner" | "accepted" | "pending";
	// True for the logged-in user's own row (the user id itself is not sent)
	isMe: boolean;
	// What they wrote with their request (only on pending rows, so only the
	// owner sees it)
	message: string | null;
};
