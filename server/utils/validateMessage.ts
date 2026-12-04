// Checks the optional { message } in the body of a join request or a decline
// Runs on the server because requests can skip the frontend
// Returns the cleaned message, null when there is none, or throws a 400
// Usage: const message = validateMessage(await readBody(event), t);

export const validateMessage = (
	body: Record<string, unknown> | null | undefined,
	t: Translate,
) => {
	const raw = body?.message ?? null;
	if (raw !== null && typeof raw !== "string") {
		throw createError({ status: 400, message: t("errors.messageText") });
	}

	const message = cleanMultilineText(raw);
	if (!message) return null;
	if (EMOJI_PATTERN.test(message)) {
		throw createError({ status: 400, message: t("errors.messageEmoji") });
	}
	if (message.length > PARTICIPATION_MESSAGE_MAX) {
		throw createError({
			status: 400,
			message: t("errors.messageMax", { max: PARTICIPATION_MESSAGE_MAX }),
		});
	}
	return message;
};
