// Participant types shared by the API (server/api) and the pages

// Someone who joined or asked to join an activity, as its owner sees them
export type Participant = {
	// Row id in activity_participants: used to accept, decline or remove
	id: string;
	username: string;
	status: "accepted" | "pending";
};
