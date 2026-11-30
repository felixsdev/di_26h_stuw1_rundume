<script setup lang="ts">
// Old address of the signup: it is step 1 of /onboarding now
// Docs: https://nuxt.com/docs/4.x/api/utils/define-page-meta
definePageMeta({
	redirect: { path: "/onboarding", query: { step: "register" } },
});
</script>

<template>
	<div />
</template>
