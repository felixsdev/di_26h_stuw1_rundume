// Turns an error from the create_activity / update_activity database functions
// into a response. A category id that doesn't exist breaks a foreign key
// (23503): that is a 400 for the form, anything else a 500 (dbError).
// The category ids are the only foreign keys that come from the request, the
// user id comes from the session
// Usage: if (error) throw activityDbError(error);

import type { PostgrestError } from "@supabase/supabase-js";

export const activityDbError = (error: PostgrestError) => {
	if (error.code === "23503") {
		return httpError(400, "One of the chosen categories does not exist");
	}
	return dbError(error);
};
