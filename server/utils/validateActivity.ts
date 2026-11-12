// Checks the body of POST /api/activities and PATCH /api/activities/:slug
// Runs on the server because requests can skip the frontend
// Returns clean values or throws a 400 with a message for the form
// Whether the categories exist is checked by the database (activityDbError in errors.ts)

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

export const validateActivity = (
	body: Record<string, unknown> | null | undefined,
) => {
	const name = cleanText(body?.name, CONTROL);
	if (!name) throw createError({ status: 400, message: "Name is required" });
	if (EMOJI_PATTERN.test(name))
		throw createError({ status: 400, message: "Name can't contain emoji" });
	if (name.length > ACTIVITY_NAME_MAX) {
		throw createError({
			status: 400,
			message: `Name can be at most ${ACTIVITY_NAME_MAX} characters`,
		});
	}

	const description = cleanText(body?.description, CONTROL_EXCEPT_NEWLINE);
	if (!description)
		throw createError({ status: 400, message: "Description is required" });
	if (EMOJI_PATTERN.test(description)) {
		throw createError({
			status: 400,
			message: "Description can't contain emoji",
		});
	}
	if (description.length > ACTIVITY_DESCRIPTION_MAX) {
		throw createError({
			status: 400,
			message: `Description can be at most ${ACTIVITY_DESCRIPTION_MAX} characters`,
		});
	}

	const moods = {} as Record<MoodKey, number>;
	const moodKeys: MoodKey[] = ["mood_energy", "mood_social", "mood_adventure"];
	for (const mood of moodKeys) {
		const value = body?.[mood];
		if (
			typeof value !== "number" ||
			!Number.isInteger(value) ||
			value < MOOD_MIN ||
			value > MOOD_MAX
		) {
			throw createError({
				status: 400,
				message: `${mood} must be a whole number from ${MOOD_MIN} to ${MOOD_MAX}`,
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
			message: "categoryIds must be a list of category ids",
		});
	}
	const categoryIds = [...new Set(rawIds as string[])];
	if (categoryIds.length < ACTIVITY_CATEGORIES_MIN) {
		throw createError({ status: 400, message: "Choose at least one category" });
	}
	if (categoryIds.length > ACTIVITY_CATEGORIES_MAX) {
		throw createError({
			status: 400,
			message: `Choose at most ${ACTIVITY_CATEGORIES_MAX} categories`,
		});
	}

	return { name, description, ...moods, categoryIds };
};
