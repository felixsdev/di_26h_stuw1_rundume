// Input limits, shared so the form fields (maxlength) and the API check the same values

export const ACTIVITY_NAME_MAX = 80;
export const ACTIVITY_DESCRIPTION_MAX = 2000;
export const ACTIVITY_CATEGORIES_MIN = 1;
export const ACTIVITY_CATEGORIES_MAX = 10;

export const MOOD_MIN = 1;
export const MOOD_MAX = 5;
// Starting value of each mood on the new activity form
export const MOOD_DEFAULT = 3;

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 30;
// Letters (any language, with their accents and vowel signs: \p{M}), digits,
// _ . - (no spaces, line breaks or invisible characters)
export const USERNAME_PATTERN = /^[\p{L}\p{M}\p{N}_.-]+$/u;

// Must match Supabase dashboard → Auth → Providers → Email (min length and
// "Lowercase, uppercase letters, digits and symbols"). Supabase checks again.
export const PASSWORD_MIN = 8;
// Symbols Supabase accepts: !@#$%^&*()_+-=[]{};'\:"|<>?,./`~
export const PASSWORD_RULES = [
	{
		label: `At least ${PASSWORD_MIN} characters`,
		test: (p: string) => p.length >= PASSWORD_MIN,
	},
	{ label: "A lowercase letter", test: (p: string) => /[a-z]/.test(p) },
	{ label: "An uppercase letter", test: (p: string) => /[A-Z]/.test(p) },
	{ label: "A digit", test: (p: string) => /[0-9]/.test(p) },
	{
		label: "A symbol",
		test: (p: string) => /[!@#$%^&*()_+\-=[\]{};'\\:"|<>?,./`~]/.test(p),
	},
];

export const isStrongPassword = (p: string) =>
	PASSWORD_RULES.every((rule) => rule.test(p));
