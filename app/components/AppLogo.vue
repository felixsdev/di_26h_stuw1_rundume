<script setup lang="ts">
// The logo: Chummli as he is, without accessories (his body from
// public/chummli/, transparent), and the name in lowercase next to him.
// Sized by the text around it (em), so the parent sets the type:
// <AppLogo class="type-title" />. markOnly: just Chummli, then the image
// carries the name for screen readers
defineProps<{ markOnly?: boolean }>();

const src = `${useRuntimeConfig().app.baseURL}chummli/koerper.webp`;
</script>

<template>
	<span class="inline-flex items-center gap-[0.3em]">
		<img
			:src="src"
			:alt="markOnly ? $t('seo.siteName') : ''"
			width="452"
			height="410"
			class="h-[1.15em] w-auto shrink-0"
		/>
		<span v-if="!markOnly" class="lowercase">{{ $t("seo.siteName") }}</span>
	</span>
</template>
