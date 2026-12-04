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

	const language = computed(() => $i18n.locale.value as Language);
	// { code, name } of each language, the name in its own language
	const languages = computed(() =>
		$i18n.locales.value.map((locale) =>
			typeof locale === "string"
				? { code: locale as Language, name: locale }
				: { code: locale.code as Language, name: locale.name ?? locale.code },
		),
	);

	const saveToAccount = (code: Language) =>
		$fetch("/api/profile", { method: "PATCH", body: { language: code } });

	// Switches the app (and the cookie), and saves it on the account
	const setLanguage = async (code: Language) => {
		await $i18n.setLocale(code);
		if (user.value) await saveToAccount(code);
	};

	// After login or signup: the account's language wins over this device's.
	// An account without one yet takes the language in use now.
	// Never throws: the language is not worth a failed login
	const adoptAccountLanguage = async () => {
		try {
			const { language: saved } = await $fetch("/api/profile");
			if (saved) {
				if (saved !== language.value) await $i18n.setLocale(saved);
			} else {
				await saveToAccount(language.value);
			}
		} catch (error) {
			console.error(error);
		}
	};

	return { language, languages, setLanguage, adoptAccountLanguage };
};
