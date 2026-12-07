// Profile types shared by the API (server/api) and the pages

import type { Tables } from "#shared/types/database.types";
import type { ActivitySummary } from "#shared/types/activity";
import type { FriendshipStatus } from "#shared/types/friend";
import type { Language } from "#shared/utils/languages";

// Someone in a list (friends, search, notifications, direct chats): the
// username and the profile photo URL, null = letter avatar
export type UserSummary = Pick<Tables<"profiles">, "username"> & {
	photo: string | null;
};

// The logged-in user's own profile, everything they can change:
// what GET and PATCH /api/profile send back.
// like_icons: one icon per like (activityIcons.ts), same order, or empty
export type Profile = Pick<
	Tables<"profiles">,
	| "username"
	| "likes"
	| "like_icons"
	| "bio"
	| "birth_date"
	| "location"
	| "instagram_url"
	| "facebook_url"
> & {
	// App language (shared/utils/languages.ts), null = not chosen yet
	language: Language | null;
	// Public URL of the profile photo, null = none (letter avatar). Changed
	// through /api/profile/photo, not PATCH /api/profile
	photo: string | null;
	// The thumbnail's URL (the photo from before thumbnails), for the small
	// avatar in the header
	thumb: string | null;
};

// A profile as everyone sees it (ProfileView): GET /api/users/:username and
// GET /api/profile/public. The age instead of the birth date (null = not
// set), isMe when it's the logged-in user's own, and the next
// PROFILE_ACTIVITIES_PREVIEW activities they joined (soonest first).
// friendship from the viewer's side (null on the own profile), friendCount
// and the newest few friends (latest accepted first). blocked: the viewer
// blocked them (never whether they blocked the viewer, server/utils/blocks.ts)
export type PublicProfile = Omit<
	Profile,
	"birth_date" | "language" | "thumb"
> & {
	age: number | null;
	isMe: boolean;
	friendship: FriendshipStatus | null;
	blocked: boolean;
	friendCount: number;
	friends: UserSummary[];
	activities: ActivitySummary[];
};
