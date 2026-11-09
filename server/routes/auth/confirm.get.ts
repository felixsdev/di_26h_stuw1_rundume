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
// /password/update). Only its path is kept.

import type { EmailOtpType } from "@supabase/supabase-js";
import { serverSupabaseClient } from "#supabase/server";

export default defineEventHandler(async (event) => {
	const query = getQuery(event);
	const tokenHash = query.token_hash as string | undefined;
	const type = query.type as EmailOtpType | undefined;

	// Only follow `next` if it points to this app, never to another site
	const origin = getRequestURL(event).origin;
	const next = new URL((query.next as string) || "/", origin);
	const redirectPath = next.origin === origin ? next.pathname : "/";

	if (tokenHash && type) {
		// Uses the login cookies, so a successful verify logs the user in
		const supabase = await serverSupabaseClient(event);
		const { error } = await supabase.auth.verifyOtp({
			token_hash: tokenHash,
			type,
		});

		if (!error) {
			// Tells the confirm page to show the success message (signup only)
			const confirmed = type === "email" ? "?confirmed=true" : "";
			return sendRedirect(event, `${redirectPath}${confirmed}`);
		}
	}

	return sendRedirect(event, "/confirm?error=invalid-link");
});
