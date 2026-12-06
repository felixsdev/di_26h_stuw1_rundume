// The app's language (German or English, nuxt.config.ts → i18n). Same URLs
// for both: the choice lives in the "lang" cookie (per device) and, for
// logged-in users, in profiles.language, so it follows them to a new device
// Docs: https://i18n.nuxtjs.org/docs/guide/lang-switcher
//
// Usage:
//   const { language, languages, setLanguage, adoptAccountLanguage } = useLanguage();
//   await setLanguage("en");      // Settings
//   await adoptAccountLanguage(); // right after signing in

export const useLanguage = () => {
	const { $i18n } = useNuxtApp();
	const { user } = useAuth();
	const { fetchProfile, updateProfile } = useProfileActions();

	const language = computed(() => $i18n.locale.value as Language);
	// { code, name } of each language, the name in its own language
	const languages = computed(() =>
		$i18n.locales.value.map((locale) =>
			typeof locale === "string"
				? { code: locale as Language, name: locale }
				: { code: locale.code as Language, name: locale.name ?? locale.code },
		),
	);

	// Saves it on the account, then switches the app (and the cookie). Saved
	// first, so a failed save leaves both on the old language
	const setLanguage = async (code: Language) => {
		if (user.value) await updateProfile({ language: code });
		await $i18n.setLocale(code);
	};

	// After login or signup: the account's language wins over this device's.
	// An account without one yet takes the language in use now.
	// Never throws: the language is not worth a failed login
	const adoptAccountLanguage = async () => {
		try {
			const { language: saved } = await fetchProfile();
			if (saved) {
				if (saved !== language.value) await $i18n.setLocale(saved);
			} else {
				await updateProfile({ language: language.value });
			}
		} catch (error) {
			console.error(error);
		}
	};

	return { language, languages, setLanguage, adoptAccountLanguage };
};
