// Input limits, shared so the form fields (maxlength) and the API check the same values

export const ACTIVITY_NAME_MAX = 80;
export const ACTIVITY_DESCRIPTION_MAX = 2000;
export const ACTIVITY_CATEGORIES_MIN = 1;
export const ACTIVITY_CATEGORIES_MAX = 3;
// Spots on an activity when it has a limit. The creator takes one, so at least
// 2 (the same check is in the Supabase project)
export const PARTICIPANTS_MIN = 2;
export const PARTICIPANTS_MAX = 999;

// Optional message with a join request or a decline (the same check is in the
// Supabase project)
export const PARTICIPATION_MESSAGE_MAX = 500;

// A chat message (the same check is in the Supabase project)
export const CHAT_MESSAGE_MAX = 1000;
// A chat loads its latest messages up to this many, older ones are not loaded
export const CHAT_MESSAGES_LIMIT = 200;
// An activity's chat is deleted this long after it ends (ends_at, else
// starts_at). A cron job in the Supabase project deletes the messages
export const CHAT_TTL_HOURS = 24;

// Groups (/chats, Groups tab)
export const GROUP_NAME_MAX = 60;
export const GROUP_DESCRIPTION_MAX = 500;
// Optional, like on activities at most this many
export const GROUP_CATEGORIES_MAX = 3;
// Public groups listed in Discover, newest first
export const GROUP_DISCOVER_LIMIT = 100;

// Activity times are entered and shown in this time zone, on the server and in
// the browser alike (activityTime.ts)
export const ACTIVITY_TIMEZONE = "Europe/Zurich";

// Location filter (FilterChips): the radius slider's range in km, and where
// it starts (the same spot the map starts at)
export const FILTER_RADIUS_MIN = 1;
export const FILTER_RADIUS_MAX = 50;
export const FILTER_DEFAULT_RADIUS = 10;
export const FILTER_DEFAULT_PLACE = {
	name: "Luzern",
	lng: 8.3093,
	lat: 47.0502,
};

// Range of each mood scale (the same check is in the Supabase project)
export const MOOD_MIN = 1;
export const MOOD_MAX = 3;
// Starting value of each mood on the new activity form
export const MOOD_DEFAULT = 2;
// Every level of a mood scale: [1, 2, 3]
export const MOOD_STEPS = Array.from(
	{ length: MOOD_MAX - MOOD_MIN + 1 },
	(_, i) => MOOD_MIN + i,
);
// The moods of an activity, in the order they are shown everywhere. levels:
// one own icon per level (MOOD_STEPS, app/assets/icons/moods/), growing with
// it; icon is the mood's own (the mood filter at 0, any level).
// label: a translation key (i18n/locales/)
export const MOODS: {
	key: MoodKey;
	label: string;
	icon: string;
	levels: string[];
}[] = [
	{
		key: "mood_energy",
		label: "moods.energy",
		icon: "mood:energy-1",
		levels: ["mood:energy-1", "mood:energy-2", "mood:energy-3"],
	},
	{
		key: "mood_social",
		label: "moods.social",
		icon: "mood:social-1",
		levels: ["mood:social-1", "mood:social-2", "mood:social-3"],
	},
	{
		key: "mood_adventure",
		label: "moods.adventure",
		icon: "mood:adventure-1",
		levels: ["mood:adventure-1", "mood:adventure-2", "mood:adventure-3"],
	},
];

// Emoji are not allowed in any text field except chat messages. \p{Regional_Indicator} matches the
// letter pairs that form flags (🇨🇭), which \p{Extended_Pictographic} doesn't.
// Used by both the API validation and the name input's pattern attribute
const EMOJI = "\\p{Extended_Pictographic}\\p{Regional_Indicator}";
export const NO_EMOJI_CHARACTERS = `[^${EMOJI}]`;
export const EMOJI_PATTERN = new RegExp(`[${EMOJI}]`, "u");

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 30;
// Letters (any language, with their accents and vowel signs: \p{M}), digits,
// _ . - (no spaces, line breaks, emoji or invisible characters).
// One source for the API check and the field's pattern attribute. Browsers
// compile that one with the v flag, which is why the "-" is escaped
export const USERNAME_CHARACTERS = "[\\p{L}\\p{M}\\p{N}_.\\-]";
export const USERNAME_PATTERN = new RegExp(`^${USERNAME_CHARACTERS}+$`, "u");

// The words on a profile that say what someone likes (optional). None or 3,
// each a single word: letters, digits and - (no spaces, _ . or emoji).
// The Supabase project checks the count too (0 or 3)
export const LIKES_COUNT = 3;
export const LIKE_MIN = 2;
export const LIKE_MAX = 20;
export const LIKE_CHARACTERS = "[\\p{L}\\p{M}\\p{N}\\-]";
export const LIKE_PATTERN = new RegExp(`^${LIKE_CHARACTERS}+$`, "u");

// Must match Supabase dashboard → Auth → Providers → Email (min length and
// "Lowercase, uppercase letters, digits and symbols"). Supabase checks again.
export const PASSWORD_MIN = 8;
// label: a translation key (i18n/locales/), {min} is PASSWORD_MIN.
// Symbols Supabase accepts: !@#$%^&*()_+-=[]{};'\:"|<>?,./`~
export const PASSWORD_RULES = [
	{
		label: "auth.passwordRules.min",
		test: (p: string) => p.length >= PASSWORD_MIN,
	},
	{
		label: "auth.passwordRules.lowercase",
		test: (p: string) => /[a-z]/.test(p),
	},
	{
		label: "auth.passwordRules.uppercase",
		test: (p: string) => /[A-Z]/.test(p),
	},
	{ label: "auth.passwordRules.digit", test: (p: string) => /[0-9]/.test(p) },
	{
		label: "auth.passwordRules.symbol",
		test: (p: string) => /[!@#$%^&*()_+\-=[\]{};'\\:"|<>?,./`~]/.test(p),
	},
];

export const isStrongPassword = (p: string) =>
	PASSWORD_RULES.every((rule) => rule.test(p));

// Profile details (/profile/edit), all optional. The same checks are in the
// Supabase project (bio and location length, link start, birth date from 1900)
export const BIO_MAX = 140;
export const LOCATION_MIN = 2;
export const LOCATION_MAX = 60;
export const SOCIAL_URL_MAX = 200;
// Youngest age a birth date may give
export const AGE_MIN = 16;
// Links must point to the profile on that site (www. and m. are fine too)
export const SOCIAL_SITES = {
	instagram_url: { label: "Instagram", host: "instagram.com" },
	facebook_url: { label: "Facebook", host: "facebook.com" },
} as const;

// Steps with a progress bar (NavSteps) from signup to the end of onboarding:
// register, profile, likes, permissions, thanks
export const ONBOARDING_STEPS = 5;

// The code in the signup email ({{ .Token }}): its digits (must match
// Supabase dashboard → Auth → Providers → Email → "Email OTP length"), and
// how long Supabase makes you wait before sending a new one
export const SIGNUP_CODE_LENGTH = 6;
export const RESEND_SECONDS = 60;

// User search (find friends): the fewest characters before it searches
export const USER_SEARCH_MIN = 2;

// Friends shown as avatars on a profile, the rest is on the friends page
export const PROFILE_FRIENDS_PREVIEW = 6;
// Upcoming activities shown on a profile ("Next 3 Activities")
export const PROFILE_ACTIVITIES_PREVIEW = 3;

// Answers to own requests (accepted, declined) stay in the notifications this
// long, at most NOTIFICATIONS_LIMIT of them
export const NOTIFICATIONS_DAYS = 30;
export const NOTIFICATIONS_LIMIT = 50;

// After a declined friend request or group invite, the same request can only
// be sent again after this many days. Who declined may reach out any time
export const CONTACT_COOLDOWN_DAYS = 30;
