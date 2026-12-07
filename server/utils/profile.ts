// The logged-in user's own profile (Profile) as GET and PATCH /api/profile
// send it: the columns to select, and the row turned into the response (the
// photo keys as URLs, an unknown language as null)
// Usage:
//   .select(PROFILE_COLUMNS) … return toProfile(data);

export const PROFILE_COLUMNS =
	"username, likes, like_icons, bio, birth_date, location, instagram_url, facebook_url, language, photo_path, thumb_path" as const;

export const toProfile = ({
	photo_path,
	thumb_path,
	language,
	...profile
}: Omit<Profile, "language" | "photo" | "thumb"> & {
	language: string | null;
	photo_path: string | null;
	thumb_path: string | null;
}): Profile => ({
	...profile,
	language: isLanguage(language) ? language : null,
	photo: photoUrl(photo_path),
	thumb: thumbUrl({ photo_path, thumb_path }),
});
