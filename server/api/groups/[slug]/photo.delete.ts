// DELETE /api/groups/:slug/photo → remove the photo of a group the
// logged-in user owns (letter avatar again)
// Response: 204, no body

export default defineEventHandler(async (event) => {
	const { group } = await requireGroupOwner(event);

	await setPhoto(
		"groups",
		group.id,
		`groups/${group.id}`,
		null,
		group.photo_path,
	);
	return null;
});
