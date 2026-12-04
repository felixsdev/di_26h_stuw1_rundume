<script setup lang="ts">
// <html lang> follows the chosen language (de-CH / en-GB), see nuxt.config.ts
// Docs: https://i18n.nuxtjs.org/docs/guide/seo
const head = useLocaleHead();
useHead({ htmlAttrs: { lang: () => head.value.htmlAttrs.lang } });
</script>

<template>
	<NuxtLayout>
		<NuxtPage />
	</NuxtLayout>
</template>
