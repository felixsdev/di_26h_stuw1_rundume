// Turns an error from the create_activity / update_activity database functions
// into a response. A category id that doesn't exist breaks the foreign key on
// the join table: that is a 400 for the form, anything else a 500 (dbError).
// Matched on the constraint name, not only on 23503 (foreign_key_violation),
// because other foreign keys (e.g. activities.user_id) raise the same code
// Usage: if (error) throw activityDbError(error);

import type { PostgrestError } from "@supabase/supabase-js";

const CATEGORY_FK = "activities_has_activity_categories_category_id_fkey";

export const activityDbError = (error: PostgrestError) => {
	const text = [error.message, error.details].join(" ");
	if (error.code === "23503" && text.includes(CATEGORY_FK)) {
		return httpError(400, "One of the chosen categories does not exist");
	}
	return dbError(error);
};
