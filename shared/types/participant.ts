// Participant types shared by the API (server/api) and the pages

// Someone in the participant list of an activity: its creator or who joined
export type Participant = {
	// Unique, so it also keys the list
	username: string;
	// Profile photo URL, null = letter avatar
	photo: string | null;
	status: "owner" | "accepted";
	// True for the logged-in user's own row (the user id itself is not sent)
	isMe: boolean;
};
