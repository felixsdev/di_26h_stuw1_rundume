// PATCH /api/profile → change the logged-in user's profile
// Body: any of { username, likes, like_icons, bio, birth_date, location,
// instagram_url, facebook_url, language } (at least one). Empty text or null clears an
// optional detail

export default defineEventHandler(async (event): Promise<Profile> => {
	// Messages in the request's language (server/utils/translate.ts)
	const t = await serverT(event);
	// The secret key skips RLS, so only ever update the logged-in user's own row
	const user = await requireUser(event);

	const body = await readBody(event);
	// Only the fields that were sent are validated and changed
	const validators = {
		username: (raw: unknown) => validateUsername(raw, t),
		likes: (raw: unknown) => validateLikes(raw, t),
		like_icons: (raw: unknown) => validateLikeIcons(raw, t),
		bio: (raw: unknown) => validateBio(raw, t),
		birth_date: (raw: unknown) => validateBirthDate(raw, t),
		location: (raw: unknown) => validateLocation(raw, t),
		instagram_url: (raw: unknown) => validateSocialUrl(raw, "instagram_url", t),
		facebook_url: (raw: unknown) => validateSocialUrl(raw, "facebook_url", t),
		language: (raw: unknown) => validateLanguage(raw, t),
	};
	const changes: Partial<Omit<Profile, "photo">> = {};
	for (const [field, validate] of Object.entries(validators)) {
		if (body?.[field] !== undefined) {
			Object.assign(changes, { [field]: validate(body[field]) });
		}
	}
	// One icon per word: both cleared or both set
	if (
		changes.likes &&
		changes.like_icons &&
		changes.likes.length !== changes.like_icons.length
	) {
		throw await apiError(event, 400, "errors.likeIcons");
	}
	if (!Object.keys(changes).length) {
		throw await apiError(event, 400, "errors.nothingToChange");
	}

	const { data, error } = await supabase
		.from("profiles")
		.update(changes)
		.eq("id", user.sub)
		.select(
			"username, likes, like_icons, bio, birth_date, location, instagram_url, facebook_url, language, photo_path",
		)
		.maybeSingle();

	if (error) {
		// 23505 = unique index on lower(username) (Supabase project), so
		// "Felix" and "felix" count as the same name
		if (error.code === "23505") {
			throw await apiError(event, 409, "errors.usernameTaken");
		}
		throw dbError(error);
	}
	if (!data) throw await apiError(event, 404, "errors.profileNotFound");

	const { photo_path, language, ...profile } = data;
	return {
		...profile,
		language: isLanguage(language) ? language : null,
		photo: photoUrl(photo_path),
	};
});
