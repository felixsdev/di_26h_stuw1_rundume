// Message the server sent with createError, or a fallback.
// Works for both useFetch and $fetch errors: both keep the parsed
// response body in `data`, and h3 puts statusMessage there.
export const apiErrorMessage = (
	error: unknown,
	fallback = "Something went wrong, please try again",
) =>
	(error as { data?: { statusMessage?: string } } | null | undefined)?.data
		?.statusMessage || fallback;
