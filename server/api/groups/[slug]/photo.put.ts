// PUT /api/groups/:slug/photo → set the photo of a group the logged-in user
// owns
// Body: multipart form data with a `photo` file (JPEG, PNG or WebP, see
// server/utils/photo.ts). Replaces the old photo and the icon (a group has
// one or the other)
// Response: { photo } (its public URL)

export default defineEventHandler(async (event) => {
	// Before reading the file, so a non-owner gets a 403 and never a 400
	const { group } = await requireGroupOwner(event);
	const photo = await readPhoto(event);

	const url = await setPhoto(
		"groups",
		group.id,
		`groups/${group.id}`,
		photo,
		group.photo_path,
	);
	const { error } = await supabase
		.from("groups")
		.update({ icon: null })
		.eq("id", group.id);
	if (error) throw dbError(error);

	return { photo: url };
});
