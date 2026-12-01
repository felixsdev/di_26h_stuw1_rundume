// Checks the optional { message } in the body of a join request or a decline
// Runs on the server because requests can skip the frontend
// Returns the cleaned message, null when there is none, or throws a 400
// Usage: const message = validateMessage(await readBody(event));

export const validateMessage = (
	body: Record<string, unknown> | null | undefined,
) => {
	const raw = body?.message ?? null;
	if (raw !== null && typeof raw !== "string") {
		throw createError({ status: 400, message: "Message must be text." });
	}

	const message = cleanMultilineText(raw);
	if (!message) return null;
	if (EMOJI_PATTERN.test(message)) {
		throw createError({ status: 400, message: "Message can't contain emoji." });
	}
	if (message.length > PARTICIPATION_MESSAGE_MAX) {
		throw createError({
			status: 400,
			message: `Message can be at most ${PARTICIPATION_MESSAGE_MAX} characters.`,
		});
	}
	return message;
};
