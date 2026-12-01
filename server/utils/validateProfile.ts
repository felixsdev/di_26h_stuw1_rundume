// Checks the optional profile details from a request body (/profile/edit)
// and the like icons (/onboarding, /profile/edit).
// Runs on the server because requests can skip the frontend.
// Each returns the cleaned value or throws a 400. Empty text = null (not set)
// Usage: const bio = validateBio(body.bio);

const badRequest = (message: string) => createError({ status: 400, message });

// Trimmed text, or null when empty. Anything but a string or null is a 400
const optionalText = (raw: unknown, name: string) => {
	if (raw === null) return null;
	if (typeof raw !== "string") throw badRequest(`${name} must be text.`);
	return raw.normalize("NFC").trim() || null;
};

// One icon per like, each an activity icon (activityIcons.ts), the same icon
// may repeat
export const validateLikeIcons = (raw: unknown) => {
	const { activityIcons } = useRuntimeConfig().public;
	// No likes, no icons (all picks empty)
	if (Array.isArray(raw) && raw.every((icon) => !icon)) return [];
	if (
		!Array.isArray(raw) ||
		raw.length !== LIKES_COUNT ||
		!raw.every((icon) => activityIcons.includes(icon))
	) {
		throw badRequest("Pick an icon for each like.");
	}
	return raw as string[];
};

export const validateBio = (raw: unknown) => {
	const bio = optionalText(raw, "Bio");
	if (bio === null) return null;
	if (bio.length > BIO_MAX)
		throw badRequest(`Bio can be at most ${BIO_MAX} characters.`);
	if (EMOJI_PATTERN.test(bio)) throw badRequest("Bio can't contain emoji.");
	return bio;
};

export const validateLocation = (raw: unknown) => {
	const location = optionalText(raw, "Location");
	if (location === null) return null;
	if (location.length < LOCATION_MIN || location.length > LOCATION_MAX) {
		throw badRequest(
			`Location must be ${LOCATION_MIN} to ${LOCATION_MAX} characters.`,
		);
	}
	if (EMOJI_PATTERN.test(location))
		throw badRequest("Location can't contain emoji.");
	return location;
};

// "YYYY-MM-DD", a real day (no 31 February), from 1900 and at least AGE_MIN
// years ago
export const validateBirthDate = (raw: unknown) => {
	const date = optionalText(raw, "Birth date");
	if (date === null) return null;
	// Round trip: 31 February rolls over into March, month 13 is invalid
	const parsed = new Date(`${date}T00:00:00Z`);
	const valid =
		/^\d{4}-\d{2}-\d{2}$/.test(date) &&
		!Number.isNaN(parsed.getTime()) &&
		parsed.toISOString().startsWith(date);
	if (!valid) throw badRequest("Enter a valid birth date.");
	if (date < "1900-01-01" || ageFromBirthDate(date) < AGE_MIN) {
		throw badRequest(`You must be at least ${AGE_MIN} years old.`);
	}
	return date;
};

// A link to a profile on the site (SOCIAL_SITES). "https://" is added when
// missing, so "instagram.com/name" works too
export const validateSocialUrl = (
	raw: unknown,
	site: keyof typeof SOCIAL_SITES,
) => {
	const { label, host } = SOCIAL_SITES[site];
	const text = optionalText(raw, `${label} link`);
	if (text === null) return null;
	const withScheme = /^https?:\/\//i.test(text) ? text : `https://${text}`;
	let url: URL;
	try {
		url = new URL(withScheme);
	} catch {
		throw badRequest(`Enter a valid ${label} link.`);
	}
	const hostOk = [host, `www.${host}`, `m.${host}`].includes(url.hostname);
	if (!hostOk || url.pathname === "/") {
		throw badRequest(`Enter a link to your ${label} profile.`);
	}
	// Always stored as https, without the "m." of the mobile site
	url.protocol = "https:";
	if (url.hostname === `m.${host}`) url.hostname = `www.${host}`;
	const clean = url.toString();
	if (clean.length > SOCIAL_URL_MAX) {
		throw badRequest(
			`${label} link can be at most ${SOCIAL_URL_MAX} characters.`,
		);
	}
	return clean;
};
