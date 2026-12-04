// Checks { body } of a new chat message (POST /api/chats/:slug/messages)
// Runs on the server because requests can skip the frontend
// Returns the cleaned text or throws a 400
// Usage: const body = validateChatMessage(await readBody(event), t);

export const validateChatMessage = (
	input: Record<string, unknown> | null | undefined,
	t: Translate,
) => {
	const raw = input?.body;
	if (typeof raw !== "string") {
		throw createError({ status: 400, message: t("errors.messageText") });
	}

	// Emoji are allowed here (unlike the other text fields)
	const body = cleanChatText(raw);
	if (!body) {
		throw createError({ status: 400, message: t("errors.messageEmpty") });
	}
	if (body.length > CHAT_MESSAGE_MAX) {
		throw createError({
			status: 400,
			message: t("errors.messageMax", { max: CHAT_MESSAGE_MAX }),
		});
	}
	return body;
};
