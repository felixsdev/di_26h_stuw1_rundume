// PATCH /api/activities/:slug → update an activity the logged-in user owns
// Body: { name, description, mood_energy, mood_social, mood_adventure, categoryIds? }
// The checks live in server/utils/validateActivity.ts (shared with POST)
// The slug stays the same so existing links keep working

import { serverSupabaseServiceRole, serverSupabaseUser } from "#supabase/server";
import type { Tables } from "~~/app/types/database.types";

type Activity = Pick<
	Tables<"activities">,
	| "id"
	| "name"
	| "slug"
	| "description"
	| "mood_energy"
	| "mood_social"
	| "mood_adventure"
>;

export default defineEventHandler(async (event): Promise<Activity> => {
	// v2 of the module returns JWT claims: the user id is `sub`
	const user = await serverSupabaseUser(event);
	if (!user) {
		throw createError({ statusCode: 401, statusMessage: "Please log in" });
	}

	const supabase = serverSupabaseServiceRole(event);
	const slug = getRouterParam(event, "slug");
	const { categoryIds, ...fields } = await validateActivity(
		supabase,
		await readBody(event),
	);

	// The secret key skips RLS, so the ownership check has to happen here
	const { data: existing, error: findError } = await supabase
		.from("activities")
		.select("id, user_id")
		.eq("slug", slug!)
		.maybeSingle();

	if (findError) throw dbError(findError);
	if (!existing) {
		throw createError({ statusCode: 404, statusMessage: "Activity not found" });
	}
	if (existing.user_id !== user.sub) {
		throw createError({
			statusCode: 403,
			statusMessage: "You can only edit your own activities",
		});
	}

	const { data: activity, error } = await supabase
		.from("activities")
		.update(fields)
		.eq("id", existing.id)
		.select("id, name, slug, description, mood_energy, mood_social, mood_adventure")
		.single();

	if (error) throw dbError(error);

	// Replace the category links: remove all, then add the selected ones
	const { error: unlinkError } = await supabase
		.from("activities_has_categories")
		.delete()
		.eq("activity_id", activity.id);

	if (unlinkError) throw dbError(unlinkError);

	if (categoryIds.length > 0) {
		const { error: linkError } = await supabase
			.from("activities_has_categories")
			.insert(
				categoryIds.map((categoryId) => ({
					activity_id: activity.id,
					category_id: categoryId,
				})),
			);

		if (linkError) throw dbError(linkError);
	}

	return activity;
});
