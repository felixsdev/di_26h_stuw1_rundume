// Participant types shared by the API (server/api) and the pages

// Someone in the participant list of an activity: its creator, who joined,
// and (only the owner sees these) who asked to join
export type Participant = {
	// Row id in activity_participants: used to accept, decline or remove.
	// null for the creator, who has no row
	id: string | null;
	username: string;
	status: "owner" | "accepted" | "pending";
};
