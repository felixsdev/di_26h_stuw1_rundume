// Logs a database error on the server and returns a generic 500 for the client,
// so table and constraint names never reach the browser
// Usage: if (error) throw dbError(error);

export const dbError = (error: unknown) => {
	console.error(error);
	return httpError(500, "Something went wrong, please try again");
};
