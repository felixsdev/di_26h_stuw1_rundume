// The statuses of a row in activity_participants. Same list as the check
// constraint activity_participants_status_check (Supabase project; keep both
// in sync). The column is text, so the generated types only say string
export const PARTICIPANT_STATUSES = [
	"pending",
	"accepted",
	"declined",
] as const;
export type ParticipantStatus = (typeof PARTICIPANT_STATUSES)[number];

export const isParticipantStatus = (
	value: unknown,
): value is ParticipantStatus =>
	PARTICIPANT_STATUSES.includes(value as ParticipantStatus);
