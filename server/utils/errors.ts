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
		message: "Something went wrong, please try again.",
	});
};

const STARTED_MESSAGE = "This activity has already started.";

// Once an activity has started, nobody can join and the owner can't change it
// or its participants anymore (deleting it and leaving still work).
// The database functions check this too (MA006)
// Usage: assertNotStarted(activity.starts_at);
export const assertNotStarted = (startsAt: string) => {
	if (Date.parse(startsAt) <= Date.now()) {
		throw createError({ status: 409, message: STARTED_MESSAGE });
	}
};

// Errors the database functions (Supabase project) raise on purpose: our own
// MA codes from join_activity, accept_request, create_activity and
// update_activity, and 23503 (foreign key) when a category id from the form
// doesn't exist. The category ids are the only foreign keys that come from the
// request, the user id comes from the session. Anything else is a 500
const RPC_ERRORS: Record<string, { status: number; message: string }> = {
	"23503": {
		status: 400,
		message: "One of the chosen categories does not exist.",
	},
	MA001: { status: 409, message: "This activity is full." },
	MA002: { status: 400, message: "You can't join your own activity." },
	MA003: {
		status: 409,
		message: "You already joined or asked to join this activity.",
	},
	MA004: {
		status: 400,
		message: "The limit can't be lower than the number of people who joined.",
	},
	MA005: { status: 404, message: "This request is no longer open." },
	MA006: { status: 409, message: STARTED_MESSAGE },
	MA007: { status: 400, message: "Start must be in the future." },
};

// Usage: if (error) throw rpcError(error);
export const rpcError = (error: PostgrestError) => {
	const known = RPC_ERRORS[error.code];
	return known ? createError(known) : dbError(error);
};
