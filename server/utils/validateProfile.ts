// Checks the optional profile details from a request body (/profile/edit)
// and the like icons (/onboarding, /profile/edit).
// Runs on the server because requests can skip the frontend.
// Each returns the cleaned value or throws a 400. Empty text = null (not set)
// t: the request's translate function (serverT, translate.ts)
// Usage: const bio = validateBio(body.bio, t);

const badRequest = (message: string) => createError({ status: 400, message });

// Cleaned text, or null when empty. Anything but a string or null is a 400.
// name: the field, a translation key (errors.fields.*)
// clean: drops control and invisible characters like right-to-left
// overrides (validateActivity.ts), one line unless the field allows more
const optionalText = (
	raw: unknown,
	name: string,
	t: Translate,
	clean: (value: unknown) => string = cleanLineText,
) => {
	if (raw === null) return null;
	if (typeof raw !== "string")
		throw badRequest(t("errors.mustBeText", { field: t(name) }));
	return clean(raw.normalize("NFC")) || null;
};

// One icon per like, each an activity icon (activityIcons.ts), the same icon
// may repeat
export const validateLikeIcons = (raw: unknown, t: Translate) => {
	const { activityIcons } = useRuntimeConfig().public;
	// No likes, no icons (all picks empty)
	if (Array.isArray(raw) && raw.every((icon) => !icon)) return [];
	if (
		!Array.isArray(raw) ||
		raw.length !== LIKES_COUNT ||
		!raw.every((icon) => activityIcons.includes(icon))
	) {
		throw badRequest(t("errors.likeIcons"));
	}
	return raw as string[];
};

export const validateBio = (raw: unknown, t: Translate) => {
	const bio = optionalText(raw, "errors.fields.bio", t, cleanMultilineText);
	if (bio === null) return null;
	if (bio.length > BIO_MAX)
		throw badRequest(t("errors.bioMax", { max: BIO_MAX }));
	if (EMOJI_PATTERN.test(bio)) throw badRequest(t("errors.bioEmoji"));
	return bio;
};

export const validateLocation = (raw: unknown, t: Translate) => {
	const location = optionalText(raw, "errors.fields.location", t);
	if (location === null) return null;
	if (location.length < LOCATION_MIN || location.length > LOCATION_MAX) {
		throw badRequest(
			t("errors.locationLength", { min: LOCATION_MIN, max: LOCATION_MAX }),
		);
	}
	if (EMOJI_PATTERN.test(location)) throw badRequest(t("errors.locationEmoji"));
	return location;
};

// "YYYY-MM-DD", a real day (no 31 February), from 1900 and at least AGE_MIN
// years ago
export const validateBirthDate = (raw: unknown, t: Translate) => {
	const date = optionalText(raw, "errors.fields.birthDate", t);
	if (date === null) return null;
	// Round trip: 31 February rolls over into March, month 13 is invalid
	const parsed = new Date(`${date}T00:00:00Z`);
	const valid =
		/^\d{4}-\d{2}-\d{2}$/.test(date) &&
		!Number.isNaN(parsed.getTime()) &&
		parsed.toISOString().startsWith(date);
	if (!valid) throw badRequest(t("errors.birthDate"));
	if (date < "1900-01-01" || ageFromBirthDate(date) < AGE_MIN) {
		throw badRequest(t("errors.ageMin", { min: AGE_MIN }));
	}
	return date;
};

// A link to a profile on the site (SOCIAL_SITES). "https://" is added when
// missing, so "instagram.com/name" works too
export const validateSocialUrl = (
	raw: unknown,
	site: keyof typeof SOCIAL_SITES,
	t: Translate,
) => {
	const { label, host } = SOCIAL_SITES[site];
	const text = optionalText(
		raw,
		site === "instagram_url"
			? "errors.fields.instagram"
			: "errors.fields.facebook",
		t,
	);
	if (text === null) return null;
	const withScheme = /^https?:\/\//i.test(text) ? text : `https://${text}`;
	let url: URL;
	try {
		url = new URL(withScheme);
	} catch {
		throw badRequest(t("errors.socialInvalid", { site: label }));
	}
	const hostOk = [host, `www.${host}`, `m.${host}`].includes(url.hostname);
	if (!hostOk || url.pathname === "/") {
		throw badRequest(t("errors.socialProfile", { site: label }));
	}
	// Always stored as https, without the "m." of the mobile site
	url.protocol = "https:";
	if (url.hostname === `m.${host}`) url.hostname = `www.${host}`;
	const clean = url.toString();
	if (clean.length > SOCIAL_URL_MAX) {
		throw badRequest(
			t("errors.socialMax", { site: label, max: SOCIAL_URL_MAX }),
		);
	}
	return clean;
};

// The app language (shared/utils/languages.ts), set from Settings and on login
// (useLanguage.ts)
export const validateLanguage = (raw: unknown, t: Translate) => {
	if (!isLanguage(raw)) throw badRequest(t("errors.language"));
	return raw;
};
