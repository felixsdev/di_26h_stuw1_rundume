// GET /auth/confirm → link from the signup, password reset and email change emails
// Docs: https://supabase.com/docs/guides/auth/server-side/email-based-auth-with-pkce-flow-for-ssr
//
// Email template links (Supabase dashboard → Auth → Email Templates):
// - Confirm signup:
//   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email
// - Reset password:
//   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery
// - Change email address:
//   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email_change
//
// Where the link leads is fixed per type and never read from the link, so a
// link can't send anyone to another site

import type { EmailOtpType } from "@supabase/supabase-js";
import { serverSupabaseClient } from "#supabase/server";

export default defineEventHandler(async (event) => {
	const { token_hash, type } = getQuery(event) as {
		token_hash?: string;
		type?: EmailOtpType;
	};
	// Passed on, so /confirm can show the text and next step for that email
	const typeParam = type ? `&type=${encodeURIComponent(type)}` : "";

	if (token_hash && type) {
		// Uses the login cookies, so a successful verify logs the user in
		const supabase = await serverSupabaseClient(event);
		const { error } = await supabase.auth.verifyOtp({ token_hash, type });

		if (!error) {
			// Password reset: keep the session so /password/update can save the
			// new password (that page signs out afterwards)
			if (type === "recovery") {
				return sendRedirect(event, "/password/update");
			}
			// Other links: sign out again. Sessions from email links skip the
			// "require current password" check, so only password logins stay
			await supabase.auth.signOut({ scope: "local" });
			return sendRedirect(event, `/confirm?confirmed=true${typeParam}`);
		}
	}

	return sendRedirect(event, `/confirm?error=invalid-link${typeParam}`);
});
