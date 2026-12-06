// DELETE /api/blocks/:username → the logged-in user unblocks that person.
// Only their own block goes: if the other one blocked them too, that stays.
// Nothing that ended with the block comes back
// Response: 204, no body

export default defineEventHandler(async (event) => {
	const { user, other } = await requireOtherUser(event, "errors.blockYourself");

	const { data, error } = await supabase
		.from("blocks")
		.delete()
		.match({ blocker_id: user.sub, blocked_id: other.id })
		.select("blocker_id");
	if (error) throw dbError(error);
	if (data.length === 0) throw await apiError(event, 404, "errors.notBlocked");

	return null;
});
