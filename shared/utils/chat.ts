// When an activity's chat is deleted: CHAT_TTL_HOURS after it ends (ends_at,
// or starts_at without an end time). The API hides it from then on, the cron
// job in the Supabase project deletes the messages within the hour
// Usage: isChatOpen(activity) / chatExpiresAt(activity)

import type { DateLocale } from "./activityTime";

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

// When a message was sent: "18:05" today, else the day ("Mon 24 Nov").
// Pass a nowIso taken on the server (useState), like formatDayHeading
export const formatChatTime = (
	iso: string,
	nowIso: string,
	locale?: DateLocale,
) =>
	zurichDateKey(iso) === zurichDateKey(nowIso)
		? isoToZurichLocal(iso).slice(11)
		: formatDayHeading(iso, nowIso, locale);

// Realtime topic of a user's direct chats: every new message in any of them,
// sent or received. The policy on realtime.messages (Supabase project)
// expects exactly this form
export const directTopic = (userId: string) => `direct:${userId}`;

// Realtime topic of a group's chat. The policy on realtime.messages
// (Supabase project, is_chat_member) expects exactly this form
export const groupTopic = (groupId: string) => `group:${groupId}`;
