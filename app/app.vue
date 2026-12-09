<script setup lang="ts">
// <html lang> follows the chosen language (de-CH / en-GB), see nuxt.config.ts.
// seo: false, no hreflang or canonical links: same URLs for both languages
// (docs/SEO.md), and those would need an i18n baseUrl
// Docs: https://i18n.nuxtjs.org/docs/guide/seo
const head = useLocaleHead({ seo: false });
const { t } = useI18n();
// Every page title ends with the app's name ("Yoga am See · Rundume"), a page
// without one shows just the name. Description and site name are the defaults
// for search results and link previews; pages may set their own (docs/SEO.md)
useHead({
	htmlAttrs: { lang: () => head.value.htmlAttrs.lang },
	titleTemplate: (title) =>
		title ? `${title} · ${t("seo.siteName")}` : t("seo.siteName"),
});
useSeoMeta({
	description: () => t("seo.description"),
	ogDescription: () => t("seo.description"),
	ogSiteName: () => t("seo.siteName"),
	ogType: "website",
});
</script>

<template>
	<NuxtLayout>
		<NuxtPage />
	</NuxtLayout>
</template>
