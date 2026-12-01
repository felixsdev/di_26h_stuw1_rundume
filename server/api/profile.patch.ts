// PATCH /api/profile → change the logged-in user's profile
// Body: any of { username, likes, like_icons, bio, birth_date, location,
// instagram_url, facebook_url } (at least one). Empty text or null clears an
// optional detail

export default defineEventHandler(async (event): Promise<Profile> => {
	// The secret key skips RLS, so only ever update the logged-in user's own row
	const user = await requireUser(event);

	const body = await readBody(event);
	// Only the fields that were sent are validated and changed
	const validators = {
		username: validateUsername,
		likes: validateLikes,
		like_icons: validateLikeIcons,
		bio: validateBio,
		birth_date: validateBirthDate,
		location: validateLocation,
		instagram_url: (raw: unknown) => validateSocialUrl(raw, "instagram_url"),
		facebook_url: (raw: unknown) => validateSocialUrl(raw, "facebook_url"),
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
		throw createError({
			status: 400,
			message: "Pick an icon for each like.",
		});
	}
	if (!Object.keys(changes).length) {
		throw createError({
			status: 400,
			message: "Send something to change.",
		});
	}

	const { data, error } = await supabase
		.from("profiles")
		.update(changes)
		.eq("id", user.sub)
		.select(
			"username, likes, like_icons, bio, birth_date, location, instagram_url, facebook_url, photo_path",
		)
		.maybeSingle();

	if (error) {
		// 23505 = unique index on lower(username) (Supabase project), so
		// "Felix" and "felix" count as the same name
		if (error.code === "23505") {
			throw createError({
				status: 409,
				message: "This username is already taken.",
			});
		}
		throw dbError(error);
	}
	if (!data) throw createError({ status: 404, message: "Profile not found." });

	const { photo_path, ...profile } = data;
	return { ...profile, photo: photoUrl(photo_path) };
});
