// GET /auth/confirm → link from the password reset and email change emails
// Docs: https://supabase.com/docs/guides/auth/server-side/email-based-auth-with-pkce-flow-for-ssr
//
// Signup has no link, only a code ({{ .Token }}, entered on /onboarding). A
// signup link sent before that change still works here (type=email)
//
// Email template links (Supabase dashboard → Auth → Email Templates):
// - Reset password:
//   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery
// - Change email address:
//   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email_change
//
// A valid link signs the user in (session in the login cookies), so there is
// no extra login after confirming. That gives no more than the mailbox already
// does: anyone with access to it can request a password reset link anyway.
//
// Where the link leads is fixed per type and never read from the link, so a
// link can't send anyone to another site

import type { EmailOtpType } from "@supabase/supabase-js";
import { serverSupabaseClient } from "#supabase/server";

// Next page per email type. An old signup link goes to the home page, which
// sends new users on to /onboarding (onboarding.global.ts)
const NEXT: Partial<Record<EmailOtpType, string>> = {
	recovery: "/password/update",
	email_change: "/confirm?confirmed=true&type=email_change",
};

// The link types sent here (email: an old signup link). A repeated parameter
// arrives as an array, so only a single string counts
const LINK_TYPES: readonly EmailOtpType[] = [
	"recovery",
	"email_change",
	"email",
];
const isLinkType = (value: unknown): value is EmailOtpType =>
	typeof value === "string" &&
	(LINK_TYPES as readonly string[]).includes(value);

export default defineEventHandler(async (event) => {
	const query = getQuery(event);
	const token_hash =
		typeof query.token_hash === "string" ? query.token_hash : undefined;
	const type = isLinkType(query.type) ? query.type : undefined;

	if (token_hash && type) {
		const supabase = await serverSupabaseClient(event);
		const { error } = await supabase.auth.verifyOtp({ token_hash, type });
		if (!error) return sendRedirect(event, NEXT[type] ?? "/");
	}

	// Passed on, so /confirm can show the text and next step for that email
	const typeParam = type ? `&type=${encodeURIComponent(type)}` : "";
	return sendRedirect(event, `/confirm?error=invalid-link${typeParam}`);
});
