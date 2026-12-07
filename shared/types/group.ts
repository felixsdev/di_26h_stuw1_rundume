// Group types shared by the API (server/api/groups) and the pages

import type { ActivitySummary } from "#shared/types/activity";
import type { CategorySummary } from "#shared/types/category";
import type { ChatMessage, LastMessage } from "#shared/types/chat";
import type { UserSummary } from "#shared/types/profile";

// Fields of the group form: the body of POST /api/groups and
// PATCH /api/groups/:slug. The photo goes up separately
export type GroupInput = {
	name: string;
	description: string;
	// None to GROUP_CATEGORIES_MAX
	categoryIds: string[];
	// Cover icon (activityIcons.ts) on its pastel color, like activities.
	// null = the cover is a photo, which goes up separately
	icon: string | null;
	// true: in Discover, anyone can join. false: only who a member invites
	isPublic: boolean;
};

// What everyone may see of a group: the name, description and its cover:
// photo URL or icon (GroupCover)
type GroupBase = {
	slug: string;
	name: string;
	description: string;
	photo: string | null;
	icon: string | null;
};

// A group in a list. memberCount: the owner included
// - GroupSummary: the user's groups in the Groups tab (GET /api/groups),
//   id for the Realtime topic (groupTopic)
// - GroupDiscoverItem: a public group to join (GET /api/groups/discover)
export type GroupSummary = Pick<
	GroupBase,
	"slug" | "name" | "photo" | "icon"
> & {
	id: string;
	memberCount: number;
	lastMessage: LastMessage | null;
};
export type GroupDiscoverItem = Pick<
	GroupBase,
	"slug" | "name" | "photo" | "icon"
> & {
	memberCount: number;
};

// Someone in a group (GroupView)
export type GroupMember = UserSummary & { isOwner: boolean };

// GET /api/groups/:slug: members get the whole group, others (a public
// group, or invited to a private one) what they need to join: also who is in it
export type GroupView =
	| (GroupBase & {
			isMember: false;
			isPublic: boolean;
			// Who invited them, while the invite is open (null = none)
			invitedBy: UserSummary | null;
			// By name
			categories: CategorySummary[];
			// Owner first, then by name
			members: GroupMember[];
			// Usernames of the members they blocked, so Join warns first.
			// Never who blocked them (server/utils/blocks.ts)
			blocked: string[];
	  })
	| (GroupBase & {
			isMember: true;
			id: string;
			isPublic: boolean;
			isOwner: boolean;
			// By name
			categories: CategorySummary[];
			// Owner first, then by name
			members: GroupMember[];
			// Upcoming, soonest first. membersOnly: only the group's members
			// see it. Who is in one (status) can't leave the group yet
			activities: (ActivitySummary & { membersOnly: boolean })[];
	  });

// GET /api/groups/:slug/invites?search=…: people to invite, and where each
// stands: member already, invited (open invite) or none
export type GroupInviteCandidate = UserSummary & {
	state: "member" | "invited" | "none";
};

// A group in a notification (invites), with its cover (GroupCover)
export type NotificationGroup = Pick<
	GroupBase,
	"slug" | "name" | "photo" | "icon"
>;

// GET /api/groups/:slug/messages: the latest messages, oldest first
export type GroupChatDetail = {
	// For the Realtime topic (groupTopic)
	groupId: string;
	// The logged-in user's username, to tell own messages apart
	me: string;
	// When the user joined (or created the group): a note in the chat
	joinedAt: string;
	isOwner: boolean;
	messages: ChatMessage[];
};
