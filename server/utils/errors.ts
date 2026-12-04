// Database errors → HTTP errors.
// All API errors use createError({ status, message }): apiErrorMessage reads
// the message. Not statusText: it is for short HTTP status texts and loses any
// character that isn't plain ASCII
// Docs: https://nuxt.com/docs/4.x/api/utils/create-error

import type { PostgrestError } from "@supabase/supabase-js";

// Logs a database error on the server and returns a generic 500 for the client,
// so table and constraint names never reach the browser. The app shows its own
// translated text for any 5xx (apiErrorMessage), so this one stays English
// Usage: if (error) throw dbError(error);
export const dbError = (error: unknown) => {
	console.error(error);
	return createError({
		status: 500,
		message: "Something went wrong, please try again.",
	});
};

// Once an activity has started, nobody can join and the owner can't change it
// or its participants anymore (deleting it and leaving still work).
// The database functions check this too (MA006)
// Usage: assertNotStarted(activity.starts_at, t);
export const assertNotStarted = (startsAt: string, t: Translate) => {
	if (Date.parse(startsAt) <= Date.now()) {
		throw createError({ status: 409, message: t("errors.started") });
	}
};

// Errors the database functions (Supabase project) raise on purpose: our own
// MA codes from join_activity, accept_request, create_activity and
// update_activity, and 23503 (foreign key) when a category id from the form
// doesn't exist. The category ids are the only foreign keys that come from the
// request, the user id comes from the session. Anything else is a 500
// key: the message's translation key (i18n/locales/)
const RPC_ERRORS: Record<string, { status: number; key: string }> = {
	"23503": { status: 400, key: "errors.categoryMissing" },
	MA001: { status: 409, key: "errors.activityFull" },
	MA002: { status: 400, key: "errors.joinOwnActivity" },
	MA003: { status: 409, key: "errors.alreadyJoined" },
	MA004: { status: 400, key: "errors.limitTooLow" },
	MA005: { status: 404, key: "errors.requestClosed" },
	MA006: { status: 409, key: "errors.started" },
	MA007: { status: 400, key: "activity.form.errors.startPast" },
};

// Usage: if (error) throw rpcError(error, t);
export const rpcError = (error: PostgrestError, t: Translate) => {
	const known = RPC_ERRORS[error.code];
	return known
		? createError({ status: known.status, message: t(known.key) })
		: dbError(error);
};
