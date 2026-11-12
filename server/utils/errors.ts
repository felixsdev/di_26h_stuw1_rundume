// Database errors → HTTP errors.
// All API errors use createError({ status, message }): apiErrorMessage reads
// the message. Not statusText: it is for short HTTP status texts and loses any
// character that isn't plain ASCII
// Docs: https://nuxt.com/docs/4.x/api/utils/create-error

import type { PostgrestError } from "@supabase/supabase-js";

// Logs a database error on the server and returns a generic 500 for the client,
// so table and constraint names never reach the browser
// Usage: if (error) throw dbError(error);
export const dbError = (error: unknown) => {
	console.error(error);
	return createError({
		status: 500,
		message: "Something went wrong, please try again",
	});
};

// For the create_activity / update_activity database functions. A category id
// that doesn't exist breaks a foreign key (23503): that is a 400 for the form,
// anything else a 500. The category ids are the only foreign keys that come
// from the request, the user id comes from the session
// Usage: if (error) throw activityDbError(error);
export const activityDbError = (error: PostgrestError) => {
	if (error.code === "23503") {
		return createError({
			status: 400,
			message: "One of the chosen categories does not exist",
		});
	}
	return dbError(error);
};
