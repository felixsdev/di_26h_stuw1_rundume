<script setup lang="ts">
// <html lang> follows the chosen language (de-CH / en-GB), see nuxt.config.ts.
// seo: false, no hreflang or canonical links: same URLs for both languages
// (CLAUDE/SEO.md), and those would need an i18n baseUrl
// Docs: https://i18n.nuxtjs.org/docs/guide/seo
const head = useLocaleHead({ seo: false });
const { t } = useI18n();
// Every page title ends with the app's name ("Yoga am See – rundume"), a page
// without one shows just the name. Description and site name are the defaults
// for search results and link previews; pages may set their own (CLAUDE/SEO.md)
useHead({
	htmlAttrs: { lang: () => head.value.htmlAttrs.lang },
	titleTemplate: (title) =>
		title ? `${title} – ${t("seo.siteName")}` : t("seo.siteName"),
	// The splash (AppSplash) once per browser session: on every later load
	// this hides it before the page paints. try: storage can be blocked
	script: [
		{
			innerHTML:
				"try{if(sessionStorage.getItem('splash'))document.documentElement.classList.add('no-splash');else sessionStorage.setItem('splash','1')}catch(e){}",
		},
	],
});
useSeoMeta({
	description: () => t("seo.description"),
	ogDescription: () => t("seo.description"),
	ogSiteName: () => t("seo.siteName"),
	ogType: "website",
});
</script>

<template>
	<AppSplash />
	<NuxtLayout>
		<NuxtPage />
	</NuxtLayout>
</template>
