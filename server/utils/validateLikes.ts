// Checks the words a user likes (exactly LIKES_COUNT single words, or none:
// the likes are optional, all fields empty clears them)
// Runs on the server because requests can skip the frontend
// Returns the cleaned words or throws a 400
// Usage: const likes = validateLikes(body.likes);

export const validateLikes = (raw: unknown) => {
	if (!Array.isArray(raw) || raw.length !== LIKES_COUNT) {
		throw createError({
			status: 400,
			message: `Enter exactly ${LIKES_COUNT} words you like.`,
		});
	}

	const likes = raw.map((word) =>
		typeof word === "string" ? word.normalize("NFC").trim() : "",
	);
	if (likes.every((word) => !word)) return [];
	for (const word of likes) {
		if (word.length < LIKE_MIN || word.length > LIKE_MAX) {
			throw createError({
				status: 400,
				message: `Each word must be ${LIKE_MIN} to ${LIKE_MAX} characters.`,
			});
		}
		// LIKE_PATTERN rejects spaces and emoji
		if (!LIKE_PATTERN.test(word)) {
			throw createError({
				status: 400,
				message: "Each word can only contain letters, numbers and -.",
			});
		}
	}
	// "Jazz" and "jazz" count as the same word
	if (new Set(likes.map((word) => word.toLowerCase())).size !== likes.length) {
		throw createError({ status: 400, message: "Enter 3 different words." });
	}
	return likes;
};
