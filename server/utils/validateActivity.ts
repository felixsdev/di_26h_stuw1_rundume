// Checks the body of POST /api/activities and PATCH /api/activities/:slug
// Runs on the server because requests can skip the frontend
// Returns clean values or throws a 400 with a message for the form
// Whether the categories exist, and whether the participant limit still fits the
// people who joined, is checked by the database (rpcError in errors.ts).
// The database checks again that the start is in the future

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Control characters (except line breaks/tabs in the description) and invisible
// formatting characters like right-to-left overrides
const INVISIBLE = /\p{Cf}/gu;
const CONTROL = /\p{Cc}/gu;
const CONTROL_EXCEPT_NEWLINE = /[^\P{Cc}\n\t]/gu;

const cleanText = (value: unknown, control: RegExp) =>
	typeof value === "string"
		? value.replace(control, "").replace(INVISIBLE, "").trim()
		: "";

// For one line of text, like a name (also used by validateGroup)
export const cleanLineText = (value: unknown) => cleanText(value, CONTROL);

// For text that may span lines, like the description (also used by
// validateMessage and validateGroup)
export const cleanMultilineText = (value: unknown) =>
	cleanText(value, CONTROL_EXCEPT_NEWLINE);

// Like INVISIBLE, but keeps what joins emoji together: the zero-width joiner
// (family, ❤️‍🔥) and tag characters (subdivision flags)
const INVISIBLE_EXCEPT_EMOJI = /[^\P{Cf}\u200D\u{E0020}-\u{E007F}]/gu;

// For chat messages, which may contain emoji (used by validateChatMessage)
export const cleanChatText = (value: unknown) =>
	typeof value === "string"
		? value
				.replace(CONTROL_EXCEPT_NEWLINE, "")
				.replace(INVISIBLE_EXCEPT_EMOJI, "")
				.trim()
		: "";

// "" or missing → null; anything else must be a time that exists
const toInstant = (value: unknown, label: string) => {
	if (value === undefined || value === null || value === "") return null;
	const iso = typeof value === "string" ? zurichLocalToIso(value) : null;
	if (!iso) {
		throw createError({
			status: 400,
			message: `${label} must be a valid date and time (it may fall in a clock change).`,
		});
	}
	return iso;
};

export const validateActivity = (
	body: Record<string, unknown> | null | undefined,
) => {
	const name = cleanText(body?.name, CONTROL);
	if (!name) throw createError({ status: 400, message: "Name is required." });
	if (EMOJI_PATTERN.test(name))
		throw createError({ status: 400, message: "Name can't contain emoji." });
	if (name.length > ACTIVITY_NAME_MAX) {
		throw createError({
			status: 400,
			message: `Name can be at most ${ACTIVITY_NAME_MAX} characters.`,
		});
	}

	// Optional: an empty description is stored as "" (the column is not null)
	const description = cleanMultilineText(body?.description);
	if (EMOJI_PATTERN.test(description)) {
		throw createError({
			status: 400,
			message: "Description can't contain emoji.",
		});
	}
	if (description.length > ACTIVITY_DESCRIPTION_MAX) {
		throw createError({
			status: 400,
			message: `Description can be at most ${ACTIVITY_DESCRIPTION_MAX} characters.`,
		});
	}

	const moods = {} as Record<MoodKey, number>;
	for (const { key: mood } of MOODS) {
		const value = body?.[mood];
		if (
			typeof value !== "number" ||
			!Number.isInteger(value) ||
			value < MOOD_MIN ||
			value > MOOD_MAX
		) {
			throw createError({
				status: 400,
				message: `${mood} must be a whole number from ${MOOD_MIN} to ${MOOD_MAX}.`,
			});
		}
		moods[mood] = value;
	}

	// Required: a list of category ids, at least one
	const rawIds = body?.categoryIds ?? [];
	if (
		!Array.isArray(rawIds) ||
		!rawIds.every((id) => typeof id === "string" && UUID.test(id))
	) {
		throw createError({
			status: 400,
			message: "categoryIds must be a list of category ids.",
		});
	}
	const categoryIds = [...new Set(rawIds as string[])];
	if (categoryIds.length < ACTIVITY_CATEGORIES_MIN) {
		throw createError({
			status: 400,
			message: "Choose at least one category.",
		});
	}
	if (categoryIds.length > ACTIVITY_CATEGORIES_MAX) {
		throw createError({
			status: 400,
			message: `Choose at most ${ACTIVITY_CATEGORIES_MAX} categories.`,
		});
	}

	// null (or left out) = no limit, otherwise a whole number of spots
	const rawMax = body?.max_participants ?? null;
	if (
		rawMax !== null &&
		(typeof rawMax !== "number" ||
			!Number.isInteger(rawMax) ||
			rawMax < PARTICIPANTS_MIN ||
			rawMax > PARTICIPANTS_MAX)
	) {
		throw createError({
			status: 400,
			message: `Participant limit must be a whole number from ${PARTICIPANTS_MIN} to ${PARTICIPANTS_MAX}.`,
		});
	}
	const max_participants = rawMax as number | null;

	const requires_approval = body?.requires_approval ?? false;
	if (typeof requires_approval !== "boolean") {
		throw createError({
			status: 400,
			message: "requires_approval must be true or false.",
		});
	}

	// Wall time in ACTIVITY_TIMEZONE ("YYYY-MM-DDTHH:mm"), stored as UTC
	const starts_at = toInstant(body?.starts_at, "Start");
	if (!starts_at)
		throw createError({ status: 400, message: "Start is required." });
	if (Date.parse(starts_at) <= Date.now()) {
		throw createError({ status: 400, message: "Start must be in the future." });
	}
	// null (or left out) = no end time
	const ends_at = toInstant(body?.ends_at, "End");
	if (ends_at && Date.parse(ends_at) <= Date.parse(starts_at)) {
		throw createError({ status: 400, message: "End must be after the start." });
	}

	// Location: required, both numbers in range (the range check is in the
	// Supabase project too)
	const lat = body?.lat ?? null;
	const lng = body?.lng ?? null;
	if (lat === null || lng === null) {
		throw createError({ status: 400, message: "Choose a location." });
	}
	const isCoordinate = (value: unknown, limit: number) =>
		typeof value === "number" &&
		Number.isFinite(value) &&
		Math.abs(value) <= limit;
	if (!(isCoordinate(lat, 90) && isCoordinate(lng, 180))) {
		throw createError({ status: 400, message: "Choose a valid location." });
	}

	// Cover icon: one of the activity icons (activityIcons.ts), or null when the cover is a photo (it goes
	// up separately, after the activity is saved)
	const icon = body?.icon ?? null;
	if (
		icon !== null &&
		!(
			typeof icon === "string" &&
			useRuntimeConfig().public.activityIcons.includes(icon)
		)
	) {
		throw createError({ status: 400, message: "Choose a valid icon." });
	}

	// Group activity: the group's slug (POST and PATCH check the user is a
	// member; the owner may move it to another group or out of it), null =
	// none. membersOnly: only that group's members see it (false without a
	// group)
	const groupSlug = body?.groupSlug ?? null;
	if (groupSlug !== null && (typeof groupSlug !== "string" || !groupSlug)) {
		throw createError({ status: 400, message: "Choose a valid group." });
	}
	const membersOnly = body?.membersOnly ?? false;
	if (typeof membersOnly !== "boolean") {
		throw createError({
			status: 400,
			message: "membersOnly must be true or false.",
		});
	}

	return {
		name,
		description,
		...moods,
		max_participants,
		requires_approval,
		starts_at,
		ends_at,
		lat: lat as number,
		lng: lng as number,
		categoryIds,
		icon: icon as string | null,
		groupSlug: groupSlug as string | null,
		membersOnly,
	};
};
