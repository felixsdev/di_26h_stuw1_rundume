// The language for server routes (useTranslation(event)): the "lang" cookie
// the app sets, else the first German or English entry in Accept-Language,
// else the default (German). Same rules as the app's own detection
// (nuxt.config.ts → i18n)
// Docs: https://i18n.nuxtjs.org/docs/guide/server-side-translations
import { isLanguage } from "../shared/utils/languages";

export default defineI18nLocaleDetector((event, config) => {
	const cookie = getCookie(event, "lang");
	if (isLanguage(cookie)) return cookie;

	const header = getRequestHeader(event, "accept-language") ?? "";
	for (const entry of header.split(",")) {
		const code = entry.split(";")[0]!.trim().split("-")[0]!.toLowerCase();
		if (isLanguage(code)) return code;
	}
	return config.defaultLocale;
});
