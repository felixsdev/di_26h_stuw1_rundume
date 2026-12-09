<script setup lang="ts">
// The logo: Chummli with his sunglasses (like the app icon, but without the
// cream square) and the name in lowercase next to him. Sized by the text
// around it (em), so the parent sets the type: <AppLogo class="type-title" />.
// markOnly: just Chummli, then the image carries the name for screen readers.
// Built from the mascot's images in public/chummli/: the glasses sit where
// app/lib/chummli.mjs (PARTS) puts them on the body (body 905 × 819, glasses
// 333 × 112 at 265, 97), here in percent of the body
defineProps<{ markOnly?: boolean }>();

const base = `${useRuntimeConfig().app.baseURL}chummli/`;
</script>

<template>
	<span class="inline-flex items-center gap-[0.3em]">
		<span
			class="relative inline-block aspect-905/819 h-[1.15em] shrink-0"
			:role="markOnly ? 'img' : undefined"
			:aria-label="markOnly ? $t('seo.siteName') : undefined"
			:aria-hidden="markOnly ? undefined : 'true'"
		>
			<img
				:src="`${base}koerper.webp`"
				alt=""
				class="absolute inset-0 size-full"
			/>
			<img
				:src="`${base}sonnenbrille.webp`"
				alt=""
				class="absolute top-[11.84%] left-[29.28%] h-[13.68%] w-[36.8%]"
			/>
		</span>
		<span v-if="!markOnly" class="lowercase">{{ $t("seo.siteName") }}</span>
	</span>
</template>
