// Vue I18n options (nuxt.config.ts → i18n.vueI18n)
// English is the base: a key missing in German shows the English text
// Docs: https://i18n.nuxtjs.org/docs/guide/locale-fallback
export default defineI18nConfig(() => ({
	fallbackLocale: "en",
}));
