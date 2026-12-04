// Checks a username from a request body
// Runs on the server because requests can skip the frontend
// Returns the cleaned username or throws a 400
// Usage: const username = validateUsername(body.username, t);

export const validateUsername = (raw: unknown, t: Translate) => {
	// NFC: an "é" typed as "e" + accent becomes one character, so the same
	// visible name is always stored the same way
	const username = typeof raw === "string" ? raw.normalize("NFC").trim() : "";
	if (!username)
		throw createError({ status: 400, message: t("errors.usernameRequired") });
	if (username.length < USERNAME_MIN || username.length > USERNAME_MAX) {
		throw createError({
			status: 400,
			message: t("errors.usernameLength", {
				min: USERNAME_MIN,
				max: USERNAME_MAX,
			}),
		});
	}
	// USERNAME_PATTERN rejects emoji
	if (!USERNAME_PATTERN.test(username)) {
		throw createError({ status: 400, message: t("errors.usernamePattern") });
	}
	return username;
};
