// Message for an error from our API or from Supabase Auth, or a fallback.
// - Our API: useFetch and $fetch errors keep the parsed response body in
//   `data`, and the createError message is in there (server/utils/errors.ts)
// - Supabase Auth (useAuth.ts): our own text for the common
//   error codes, otherwise the Auth server's message. Network errors aren't
//   Auth API errors, so they get the fallback
// Codes: https://supabase.com/docs/guides/auth/debugging/error-codes

import { isAuthApiError } from "@supabase/supabase-js";

const AUTH_MESSAGES: Record<string, string> = {
	invalid_credentials: "Wrong email or password.",
	email_not_confirmed:
		"Confirm your email first: register again with this address to get a new code.",
	otp_expired: "This code is wrong or has expired.",
	current_password_mismatch: "Your current password is wrong.",
	current_password_required: "Enter your current password.",
	same_password: "Your new password must be different from the current one.",
	weak_password: "This password does not meet the rules.",
	email_exists: "This email address is already in use.",
	email_address_invalid: "This email address can't be used, try another one.",
	over_email_send_rate_limit:
		"Too many emails sent, please wait a few minutes and try again.",
	over_request_rate_limit:
		"Too many attempts, please wait a few minutes and try again.",
};

export const apiErrorMessage = (
	error: unknown,
	fallback = "Something went wrong, please try again.",
) => {
	if (isAuthApiError(error)) {
		return (error.code && AUTH_MESSAGES[error.code]) || error.message;
	}
	return (
		(error as { data?: { message?: string } } | null | undefined)?.data
			?.message || fallback
	);
};
