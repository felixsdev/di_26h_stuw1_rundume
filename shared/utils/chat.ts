// When an activity's chat is deleted: CHAT_TTL_HOURS after it ends (ends_at,
// or starts_at without an end time). The API hides it from then on, the cron
// job in the Supabase project deletes the messages within the hour
// Usage: isChatOpen(activity) / chatExpiresAt(activity)

type ChatTimes = { starts_at: string; ends_at: string | null };

// ISO string
export const chatExpiresAt = ({ starts_at, ends_at }: ChatTimes) =>
	new Date(
		Date.parse(ends_at ?? starts_at) + CHAT_TTL_HOURS * 60 * 60 * 1000,
	).toISOString();

export const isChatOpen = (activity: ChatTimes, now = Date.now()) =>
	Date.parse(chatExpiresAt(activity)) > now;

// Realtime topic of an activity's chat. The policy on realtime.messages
// (Supabase project) expects exactly this form
export const chatTopic = (activityId: string) => `chat:${activityId}`;
