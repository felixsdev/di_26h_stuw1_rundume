<script setup lang="ts">
// The app's name as a text logo, top left on the sand next to the app (wide
// screens only, from 864 px, where the sand has room for it), all lowercase.
// Links home
</script>

<template>
	<NuxtLink
		to="/"
		class="fixed top-6 left-8 hidden hover-grow rounded-small type-title lowercase focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink min-[54rem]:block"
	>
		{{ $t("seo.siteName") }}
	</NuxtLink>
</template>
