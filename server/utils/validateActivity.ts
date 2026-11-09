// Checks the body of POST /api/activities and PATCH /api/activities/:slug
// Runs on the server because requests can skip the frontend
// Returns clean values or throws a 400 with a message for the form

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "~~/app/types/database.types";

const MOODS = ["mood_energy", "mood_social", "mood_adventure"] as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Control characters (except line breaks/tabs in the description) and invisible
// formatting characters like right-to-left overrides
const INVISIBLE = /\p{Cf}/gu;
const CONTROL = /\p{Cc}/gu;
const CONTROL_EXCEPT_NEWLINE = /[^\P{Cc}\n\t]/gu;

const badRequest = (statusMessage: string) =>
	createError({ statusCode: 400, statusMessage });

const cleanText = (value: unknown, control: RegExp) =>
	typeof value === "string"
		? removeEmoji(value).replace(control, "").replace(INVISIBLE, "").trim()
		: "";

export const validateActivity = async (
	supabase: SupabaseClient<Database>,
	body: Record<string, unknown> | null | undefined,
) => {
	const name = cleanText(body?.name, CONTROL);
	if (!name) throw badRequest("Name is required");
	if (name.length > ACTIVITY_NAME_MAX) {
		throw badRequest(`Name can be at most ${ACTIVITY_NAME_MAX} characters`);
	}

	const description = cleanText(body?.description, CONTROL_EXCEPT_NEWLINE);
	if (!description) throw badRequest("Description is required");
	if (description.length > ACTIVITY_DESCRIPTION_MAX) {
		throw badRequest(
			`Description can be at most ${ACTIVITY_DESCRIPTION_MAX} characters`,
		);
	}

	const moods = {} as Record<(typeof MOODS)[number], number>;
	for (const mood of MOODS) {
		const value = body?.[mood];
		if (
			typeof value !== "number" ||
			!Number.isInteger(value) ||
			value < MOOD_MIN ||
			value > MOOD_MAX
		) {
			throw badRequest(
				`${mood} must be a whole number from ${MOOD_MIN} to ${MOOD_MAX}`,
			);
		}
		moods[mood] = value;
	}

	// Required: a list of existing category ids, at least one
	const rawIds = body?.categoryIds ?? [];
	if (
		!Array.isArray(rawIds) ||
		!rawIds.every((id) => typeof id === "string" && UUID.test(id))
	) {
		throw badRequest("categoryIds must be a list of category ids");
	}
	const categoryIds = [...new Set(rawIds as string[])];
	if (categoryIds.length < ACTIVITY_CATEGORIES_MIN) {
		throw badRequest("Choose at least one category");
	}
	if (categoryIds.length > ACTIVITY_CATEGORIES_MAX) {
		throw badRequest(
			`Choose at most ${ACTIVITY_CATEGORIES_MAX} categories`,
		);
	}

	// Checked before writing, so the user gets a 400 instead of a 500
	const { data, error } = await supabase
		.from("categories")
		.select("id")
		.in("id", categoryIds);
	if (error) throw dbError(error);
	if (data.length !== categoryIds.length) {
		throw badRequest("One of the chosen categories does not exist");
	}

	return { name, description, ...moods, categoryIds };
};
