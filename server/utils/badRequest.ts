// Returns a 400 whose message the form shows to the user
// Usage: throw badRequest("Name is required");

export const badRequest = (statusMessage: string) =>
	createError({ statusCode: 400, statusMessage });
