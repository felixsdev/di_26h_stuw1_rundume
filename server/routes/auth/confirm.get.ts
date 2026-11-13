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

import { createClient, type EmailOtpType } from "@supabase/supabase-js";
import { serverSupabaseClient } from "#supabase/server";

export default defineEventHandler(async (event) => {
	const { token_hash, type } = getQuery(event) as {
		token_hash?: string;
		type?: EmailOtpType;
	};
	// Passed on, so /confirm can show the text and next step for that email
	const typeParam = type ? `&type=${encodeURIComponent(type)}` : "";

	// Password reset: verify with the login cookies, so the session is kept and
	// /password/update can save the new password (that page signs out afterwards)
	if (token_hash && type === "recovery") {
		const supabase = await serverSupabaseClient(event);
		const { error } = await supabase.auth.verifyOtp({ token_hash, type });
		if (!error) return sendRedirect(event, "/password/update");
	}
	// Other links: nobody gets logged in. Sessions from email links skip the
	// "require current password" check, so only password logins stay.
	// A client of its own keeps the session in memory, never in a cookie
	// (signing out the cookie client afterwards doesn't remove a cookie set in
	// the same response). signOut ends that session on the Auth server too
	else if (token_hash && type) {
		const { url, key } = useRuntimeConfig(event).public.supabase;
		const supabase = createClient(url, key, {
			auth: { persistSession: false, autoRefreshToken: false },
		});
		const { error } = await supabase.auth.verifyOtp({ token_hash, type });
		if (!error) {
			await supabase.auth.signOut({ scope: "local" });
			return sendRedirect(event, `/confirm?confirmed=true${typeParam}`);
		}
	}

	return sendRedirect(event, `/confirm?error=invalid-link${typeParam}`);
});
