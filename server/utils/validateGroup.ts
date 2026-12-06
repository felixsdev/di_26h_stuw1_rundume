// Checks the body of POST /api/groups and PATCH /api/groups/:slug (GroupInput)
// The icon check is the same as for activities (validateActivity)
// Runs on the server because requests can skip the frontend
// Returns clean values or throws a 400 with a message for the form.
// Whether the categories exist is checked by the database (23503, groupError)
// Usage: const values = validateGroup(await readBody(event), t);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const validateGroup = (
	body: Record<string, unknown> | null | undefined,
	t: Translate,
): GroupInput => {
	const name = cleanLineText(body?.name);
	if (!name)
		throw createError({ status: 400, message: t("errors.nameRequired") });
	if (EMOJI_PATTERN.test(name))
		throw createError({ status: 400, message: t("errors.nameEmoji") });
	if (name.length > GROUP_NAME_MAX) {
		throw createError({
			status: 400,
			message: t("errors.nameMax", { max: GROUP_NAME_MAX }),
		});
	}

	// Optional: an empty description is stored as ""
	const description = cleanMultilineText(body?.description);
	if (EMOJI_PATTERN.test(description)) {
		throw createError({
			status: 400,
			message: t("activity.form.errors.descriptionEmoji"),
		});
	}
	if (description.length > GROUP_DESCRIPTION_MAX) {
		throw createError({
			status: 400,
			message: t("errors.descriptionMax", { max: GROUP_DESCRIPTION_MAX }),
		});
	}

	// Optional: a list of category ids (left out = none), at most
	// GROUP_CATEGORIES_MAX
	const rawIds = body?.categoryIds ?? [];
	if (
		!Array.isArray(rawIds) ||
		!rawIds.every((id) => typeof id === "string" && UUID.test(id))
	) {
		throw createError({ status: 400, message: t("errors.categoryIds") });
	}
	const categoryIds = [...new Set(rawIds as string[])];
	if (categoryIds.length > GROUP_CATEGORIES_MAX) {
		throw createError({
			status: 400,
			message: t("errors.categoriesMax", { max: GROUP_CATEGORIES_MAX }),
		});
	}

	const isPublic = body?.isPublic ?? false;
	if (typeof isPublic !== "boolean") {
		throw createError({
			status: 400,
			message: t("errors.mustBeBoolean", {
				field: t("errors.fields.isPublic"),
			}),
		});
	}

	// Cover icon: one of the activity icons (activityIcons.ts), or null when
	// the cover is a photo (it goes up separately, after the group is saved)
	const icon = body?.icon ?? null;
	if (
		icon !== null &&
		!(
			typeof icon === "string" &&
			useRuntimeConfig().public.activityIcons.includes(icon)
		)
	) {
		throw createError({ status: 400, message: t("errors.validIcon") });
	}

	return {
		name,
		description,
		categoryIds,
		isPublic,
		icon: icon as string | null,
	};
};

// Database errors when saving a group: 23503 is a category id from the
// form (the only foreign key from the request), anything else is a 500
// Usage: if (error) throw groupError(error, t);
export const groupError = (error: { code: string }, t: Translate) =>
	error.code === "23503"
		? createError({ status: 400, message: t("errors.categoryMissing") })
		: dbError(error);
