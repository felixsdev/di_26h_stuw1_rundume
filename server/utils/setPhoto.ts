// Sets (or with null removes) the photo of a profile, activity or group row:
// upload the new file, save its key in the row, then remove the old file.
// If saving the row fails, the new file is removed again, so nothing is left
// behind. Callers check who may change the row first.
// Usage:
//   const photo = await setPhoto("profiles", user.sub, `profiles/${user.sub}`, await readPhoto(event), oldKey);
//   await setPhoto("activities", activity.id, `activities/${activity.id}`, null, activity.photo_path);
// Returns the new photo URL (null after removing)

export const setPhoto = async (
	table: "profiles" | "activities" | "groups",
	id: string,
	folder: string,
	photo: Photo | null,
	oldKey: string | null,
) => {
	const key = photo ? await uploadPhoto(folder, photo) : null;

	const { error } = await supabase
		.from(table)
		.update({ photo_path: key })
		.eq("id", id);
	if (error) {
		await removePhoto(key);
		throw dbError(error);
	}

	await removePhoto(oldKey);
	return photoUrl(key);
};
