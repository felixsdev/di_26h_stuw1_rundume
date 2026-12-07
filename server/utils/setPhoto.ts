// Sets (or with null removes) the photo of a profile, activity or group row:
// upload the new files (photo and thumbnail), save their keys in the row,
// then remove the old files. If saving the row fails, the new files are
// removed again, so nothing is left behind. Callers check who may change the
// row first.
// old: the row's current keys (photo_path, thumb_path)
// extra: more columns for the same update, e.g. { icon: null } (activities
// and groups have a photo or an icon), so both change in one write
// Usage:
//   const photo = await setPhoto("profiles", user.sub, `profiles/${user.sub}`, await readPhoto(event), row);
//   await setPhoto("activities", activity.id, `activities/${activity.id}`, null, activity);
//   await setPhoto("groups", group.id, `groups/${group.id}`, photo, group, { icon: null });
// Returns the new photo URL (null after removing)

export const setPhoto = async (
	table: "profiles" | "activities" | "groups",
	id: string,
	folder: string,
	photo: Photo | null,
	old: PhotoKeys,
	extra: { icon?: null } = {},
) => {
	const keys: PhotoKeys = photo
		? await uploadPhoto(folder, photo)
		: { photo_path: null, thumb_path: null };

	// Profiles have no icon, so extra only goes to the other tables
	const { error } =
		table === "profiles"
			? await supabase.from(table).update(keys).eq("id", id)
			: await supabase
					.from(table)
					.update({ ...keys, ...extra })
					.eq("id", id);
	if (error) {
		await removePhoto(keys.photo_path, keys.thumb_path);
		throw dbError(error);
	}

	await removePhoto(old.photo_path, old.thumb_path);
	return photoUrl(keys.photo_path);
};
