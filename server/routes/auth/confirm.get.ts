// GET /auth/confirm → link from the signup and password reset emails
// Docs: https://supabase.com/docs/guides/auth/server-side/email-based-auth-with-pkce-flow-for-ssr
//
// Email template links (Supabase dashboard → Auth → Email Templates):
// - Confirm signup:
//   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next={{ .RedirectTo }}
// - Reset password:
//   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next={{ .RedirectTo }}
// - Change email address:
//   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email_change&next={{ .RedirectTo }}
//
// RedirectTo is the full URL from `emailRedirectTo` (register.vue → /confirm,
// email/change.vue → /profile) or `redirectTo` (password/reset.vue →
// /password/update). Only its path is kept, and only the reset link follows
// it. The other links end on /confirm, signed out.

import type { EmailOtpType } from "@supabase/supabase-js";
import { serverSupabaseClient } from "#supabase/server";

export default defineEventHandler(async (event) => {
	const query = getQuery(event);
	const tokenHash = query.token_hash as string | undefined;
	const type = query.type as EmailOtpType | undefined;

	// Only follow `next` if it points to this app, never to another site.
	// A malformed `next` (e.g. "http://") makes new URL() throw, so use "/"
	const origin = getRequestURL(event).origin;
	let redirectPath = "/";
	try {
		const next = new URL((query.next as string) || "/", origin);
		if (next.origin === origin) redirectPath = next.pathname;
	} catch {
		// Keep "/"
	}

	if (tokenHash && type) {
		// Uses the login cookies, so a successful verify logs the user in
		const supabase = await serverSupabaseClient(event);
		const { error } = await supabase.auth.verifyOtp({
			token_hash: tokenHash,
			type,
		});

		if (!error) {
			// Password reset: keep the session so /password/update can save the
			// new password (that page signs out afterwards)
			if (type === "recovery") {
				return sendRedirect(event, redirectPath);
			}
			// Other links: sign out again. Sessions from email links skip the
			// "require current password" check, so only password logins stay
			await supabase.auth.signOut({ scope: "local" });
			return sendRedirect(event, "/confirm?confirmed=true");
		}
	}

	// Pass the type on, so /confirm can show the next step for that email
	const typeParam = type ? `&type=${encodeURIComponent(type)}` : "";
	return sendRedirect(event, `/confirm?error=invalid-link${typeParam}`);
});
