// Checks the words a user likes (exactly LIKES_COUNT single words, or none:
// the likes are optional, all fields empty clears them)
// Runs on the server because requests can skip the frontend
// Returns the cleaned words or throws a 400
// Usage: const likes = validateLikes(body.likes, t);

export const validateLikes = (raw: unknown, t: Translate) => {
	if (!Array.isArray(raw) || raw.length !== LIKES_COUNT) {
		throw createError({
			status: 400,
			message: t("errors.likesCount", { count: LIKES_COUNT }),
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
				message: t("errors.likeLength", { min: LIKE_MIN, max: LIKE_MAX }),
			});
		}
		// LIKE_PATTERN rejects spaces and emoji
		if (!LIKE_PATTERN.test(word)) {
			throw createError({ status: 400, message: t("errors.likePattern") });
		}
	}
	// "Jazz" and "jazz" count as the same word
	if (new Set(likes.map((word) => word.toLowerCase())).size !== likes.length) {
		throw createError({
			status: 400,
			message: t("errors.likesDifferent", { count: LIKES_COUNT }),
		});
	}
	return likes;
};
