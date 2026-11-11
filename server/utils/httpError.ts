// Returns an HTTP error whose message the page shows to the user
// (apiErrorMessage reads it). Used for every status, so all routes build their
// errors the same way
// Usage: throw httpError(400, "Name is required");

export const httpError = (statusCode: number, statusMessage: string) =>
	createError({ statusCode, statusMessage });
