// Sets (or with null removes) the photo of a profile, activity or group row:
// upload the new file, save its key in the row, then remove the old file.
// If saving the row fails, the new file is removed again, so nothing is left
// behind. Callers check who may change the row first.
// extra: more columns for the same update, e.g. { icon: null } (activities
// and groups have a photo or an icon), so both change in one write
// Usage:
//   const photo = await setPhoto("profiles", user.sub, `profiles/${user.sub}`, await readPhoto(event), oldKey);
//   await setPhoto("activities", activity.id, `activities/${activity.id}`, null, activity.photo_path);
//   await setPhoto("groups", group.id, `groups/${group.id}`, photo, group.photo_path, { icon: null });
// Returns the new photo URL (null after removing)

export const setPhoto = async (
	table: "profiles" | "activities" | "groups",
	id: string,
	folder: string,
	photo: Photo | null,
	oldKey: string | null,
	extra: { icon?: null } = {},
) => {
	const key = photo ? await uploadPhoto(folder, photo) : null;

	// Profiles have no icon, so extra only goes to the other tables
	const { error } =
		table === "profiles"
			? await supabase.from(table).update({ photo_path: key }).eq("id", id)
			: await supabase
					.from(table)
					.update({ photo_path: key, ...extra })
					.eq("id", id);
	if (error) {
		await removePhoto(key);
		throw dbError(error);
	}

	await removePhoto(oldKey);
	return photoUrl(key);
};
