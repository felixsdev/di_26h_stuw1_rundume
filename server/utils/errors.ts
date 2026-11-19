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
// that doesn't exist breaks a foreign key (23503): that is a 400 for the form.
// The category ids are the only foreign keys that come from the request, the
// user id comes from the session
// Usage: if (error) throw activityDbError(error);
export const activityDbError = (error: PostgrestError) => {
	if (error.code === "23503") {
		return createError({
			status: 400,
			message: "One of the chosen categories does not exist",
		});
	}
	return participationDbError(error);
};

const STARTED_MESSAGE = "This activity has already started";

// Once an activity has started, nobody can join and the owner can't change it
// or its participants anymore (deleting it and leaving still work).
// The database functions check this too (MA006)
// Usage: assertNotStarted(activity.starts_at);
export const assertNotStarted = (startsAt: string) => {
	if (Date.parse(startsAt) <= Date.now()) {
		throw createError({ status: 409, message: STARTED_MESSAGE });
	}
};

// Our own error codes, raised by the database functions join_activity,
// accept_request, create_activity and update_activity (Supabase project).
// Anything else is a 500
const PARTICIPATION_ERRORS: Record<
	string,
	{ status: number; message: string }
> = {
	MA001: { status: 409, message: "This activity is full" },
	MA002: { status: 400, message: "You can't join your own activity" },
	MA003: {
		status: 409,
		message: "You already joined or asked to join this activity",
	},
	MA004: {
		status: 400,
		message: "The limit can't be lower than the number of people who joined",
	},
	MA005: { status: 404, message: "This request is no longer open" },
	MA006: { status: 409, message: STARTED_MESSAGE },
	MA007: { status: 400, message: "Start must be in the future" },
};

// Usage: if (error) throw participationDbError(error);
export const participationDbError = (error: PostgrestError) => {
	const known = PARTICIPATION_ERRORS[error.code];
	return known ? createError(known) : dbError(error);
};
