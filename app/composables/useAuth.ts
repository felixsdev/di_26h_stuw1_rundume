// Who is logged in? Sign up, log in, log out and the account emails.
// The only file in app/ that uses Supabase Auth.
// Errors are thrown; use apiErrorMessage() to display them.
// Navigation after an action is up to the page.
// Docs: https://supabase.com/docs/reference/javascript/auth-signinwithpassword
//
// @nuxtjs/supabase keeps the session in a cookie (needed for SSR):
// - useSupabaseClient(): the module creates the client
// - user is the module's state: it fills it from the cookie, on the server too.
//   So the middleware just reads it; loadUser below is only for right after
//   signing in
//
// Usage:
//   const { user, signIn, signUp, verifySignupCode, signOut } = useAuth();
//   const { rememberReturn, takeReturn } = useAuth();

export const useAuth = () => {
	const supabase = useSupabaseClient();

	// The JWT claims of the signed-in user (sub, email, amr, ...), or null.
	// The same for every page and component
	const user = useSupabaseUser();

	// The module also updates user after a login, but only a moment later. Set
	// it right away, so the middleware of the next page sees it
	const loadUser = async () => {
		const { data } = await supabase.auth.getClaims();
		user.value = data?.claims ?? null;
	};

	const signIn = async (email: string, password: string) => {
		const { error } = await supabase.auth.signInWithPassword({
			email,
			password,
		});
		if (error) throw error;
		await loadUser();
	};

	// The confirmation email only has a code ({{ .Token }} in the "Confirm
	// signup" template, no link), entered on /onboarding (verifySignupCode).
	// Returns true when Supabase sent that email first, so there is no session yet
	const signUp = async (email: string, password: string) => {
		const { data, error } = await supabase.auth.signUp({ email, password });
		if (error) throw error;
		if (data.session) await loadUser();
		return !data.session;
	};

	// The code from the signup email (SIGNUP_CODE_LENGTH digits, {{ .Token }} in the
	// "Confirm signup" template). A right code confirms the email and signs in.
	// Docs: https://supabase.com/docs/reference/javascript/auth-verifyotp
	const verifySignupCode = async (email: string, token: string) => {
		const { error } = await supabase.auth.verifyOtp({
			email,
			token,
			type: "email",
		});
		if (error) throw error;
		await loadUser();
	};

	// Sends the signup email again, with a new code. Supabase allows it once
	// every 60 seconds (RESEND_SECONDS).
	// Docs: https://supabase.com/docs/reference/javascript/auth-resend
	const resendSignupCode = async (email: string) => {
		const { error } = await supabase.auth.resend({ type: "signup", email });
		if (error) throw error;
	};

	// Never throws: with scope "local" the session is cleared even on error (only
	// revoking the refresh token on the server failed), so the user is signed
	// out either way
	const signOut = async () => {
		const { error } = await supabase.auth.signOut({ scope: "local" });
		if (error) console.error(error);
		user.value = null;
		// Forget all loaded data, so the next user doesn't see it for a moment
		clearNuxtData();
	};

	// The email links to /auth/confirm (email template), which always continues
	// to /password/update
	const requestPasswordReset = async (email: string) => {
		const { error } = await supabase.auth.resetPasswordForEmail(email);
		if (error) throw error;
	};

	// The Auth server checks currentPassword, because "require current password"
	// is enabled in the Supabase project. A session from a reset link skips that
	// check, so /password/update leaves it out
	const updatePassword = async (
		newPassword: string,
		currentPassword?: string,
	) => {
		const { error } = await supabase.auth.updateUser({
			password: newPassword,
			current_password: currentPassword,
		});
		if (error) throw error;
	};

	// Supabase sends a link to the new address only ("Secure email change" is
	// off in the dashboard). The email changes once that link is opened, see
	// /auth/confirm (type=email_change)
	const changeEmail = async (newEmail: string) => {
		const { error } = await supabase.auth.updateUser({ email: newEmail });
		if (error) throw error;
	};

	// Where to go after signing in (and onboarding): a page that needed a
	// login, e.g. a shared group or activity link. A cookie, so it survives
	// the signup steps and the code email. Only in-app paths ("/…", not
	// "//host"), so it can't lead to another site. Kept for an hour
	const returnTo = useCookie<string | null>("return-to", {
		default: () => null,
		maxAge: 60 * 60,
		sameSite: "lax",
	});
	const isAppPath = (path: string) =>
		path.startsWith("/") && !path.startsWith("//");
	const rememberReturn = (path: string) => {
		if (isAppPath(path) && path !== "/") returnTo.value = path;
	};
	// The remembered path (then forgotten), or "/"
	const takeReturn = () => {
		const path = returnTo.value;
		returnTo.value = null;
		return path && isAppPath(path) ? path : "/";
	};

	return {
		user,
		rememberReturn,
		takeReturn,
		signIn,
		signUp,
		verifySignupCode,
		resendSignupCode,
		signOut,
		requestPasswordReset,
		updatePassword,
		changeEmail,
	};
};
