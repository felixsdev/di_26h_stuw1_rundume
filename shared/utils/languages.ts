// The app's languages, the codes of i18n.locales in nuxt.config.ts (keep both
// in sync). Used where the i18n module's list isn't at hand: the server's
// locale detector and profile validation (profiles.language)
export const LANGUAGES = ["de", "en"] as const;
export type Language = (typeof LANGUAGES)[number];

export const isLanguage = (value: unknown): value is Language =>
	LANGUAGES.includes(value as Language);
