// Participant and join request types shared by the API (server/api) and the pages

// Someone who joined an activity, as its owner sees them
export type Participant = {
	// Row id in activity_participants, used to remove them
	id: string;
	username: string;
};

// A join request on /api/requests. Incoming: someone wants to join one of my
// activities. Outgoing: I asked to join someone else's
export type JoinRequest = {
	// Row id in activity_participants, used to accept or decline
	id: string;
	username: string;
	status: "pending" | "declined";
	activity: { name: string; slug: string };
};

export type Requests = {
	incoming: JoinRequest[];
	outgoing: JoinRequest[];
};
