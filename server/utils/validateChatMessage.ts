// Checks { body } of a new chat message (POST /api/chats/:slug/messages)
// Runs on the server because requests can skip the frontend
// Returns the cleaned text or throws a 400
// Usage: const body = validateChatMessage(await readBody(event));

export const validateChatMessage = (
	input: Record<string, unknown> | null | undefined,
) => {
	const raw = input?.body;
	if (typeof raw !== "string") {
		throw createError({ status: 400, message: "Message must be text" });
	}

	const body = cleanMultilineText(raw);
	if (!body) {
		throw createError({ status: 400, message: "Message can't be empty" });
	}
	if (EMOJI_PATTERN.test(body)) {
		throw createError({ status: 400, message: "Message can't contain emoji" });
	}
	if (body.length > CHAT_MESSAGE_MAX) {
		throw createError({
			status: 400,
			message: `Message can be at most ${CHAT_MESSAGE_MAX} characters`,
		});
	}
	return body;
};
