// Message for an error from our API or from Supabase Auth, or a fallback.
// - Our API: useFetch and $fetch errors keep the parsed response body in
//   `data`, and the createError message is in there (server/utils/errors.ts)
// - Supabase Auth (useAuth.ts): our own text for the common
//   error codes, otherwise the fallback (the Auth server's message is only
//   in English, it goes to the console). Network errors aren't Auth API
//   errors, so they get the fallback too
// Codes: https://supabase.com/docs/guides/auth/debugging/error-codes

import { isAuthApiError } from "@supabase/supabase-js";

// Supabase Auth error codes with our own text (authErrors.<code> in
// i18n/locales/)
const AUTH_CODES = new Set([
	"invalid_credentials",
	"email_not_confirmed",
	"otp_expired",
	"current_password_mismatch",
	"current_password_required",
	"same_password",
	"weak_password",
	"email_exists",
	"email_address_invalid",
	"over_email_send_rate_limit",
	"over_request_rate_limit",
]);

// Our API already answers in the app's language (server/utils/errors.ts).
// t: pass the one from setup when called later, e.g. after an await in an
// event handler (useAction.ts); in templates the default works
export const apiErrorMessage = (
	error: unknown,
	t: (key: string) => string = useNuxtApp().$i18n.t,
) => {
	if (isAuthApiError(error)) {
		if (error.code && AUTH_CODES.has(error.code))
			return t(`authErrors.${error.code}`);
		console.error(error);
		return t("errors.generic");
	}
	// A 5xx (dbError) says only "something went wrong": our own text for it
	const fetchError = error as
		{ status?: number; data?: { message?: string } } | null | undefined;
	if ((fetchError?.status ?? 0) >= 500) return t("errors.generic");
	return fetchError?.data?.message || t("errors.generic");
};
