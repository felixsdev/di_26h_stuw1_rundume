<script setup lang="ts">
import type { NuxtError } from "#app";

// Rendered by Nuxt instead of app.vue whenever an error is thrown (404 and
// every other error). Laid out like the welcome screen: the illustration,
// one big title, one button at the bottom, but with the bottom nav
const props = defineProps<{ error: NuxtError }>();

const isNotFound = computed(() => props.error.status === 404);
const { t } = useI18n();
const title = computed(() =>
	isNotFound.value ? t("error.notFound") : t("error.generic"),
);

// The title in the tab, following the error. <html lang> as in app.vue,
// which this page replaces
const head = useLocaleHead({ seo: false });
useHead({ title, htmlAttrs: { lang: () => head.value.htmlAttrs.lang } });

// Clear the error state and leave the error page
const leave = (to: string) => clearError({ redirect: to });
</script>

<template>
	<!-- Nuxt renders this file instead of app.vue, so it uses the layout itself.
	     Named, since on the client the failed route has no layout to pick.
	     Default, with the bottom nav as another way out -->
	<NuxtLayout name="default">
		<!-- Full screen height (minus the layout's py-6 and the bottom nav),
		     so the button sits at the bottom, right above the nav -->
		<div
			class="flex min-h-[calc(var(--screen-height)-3rem-var(--nav-height))] flex-col gap-4"
		>
			<!-- Page missing: Chummli, like the welcome screen (the box keeps
			     its size while the client-only canvas loads). Other errors: a
			     snowman on a blob (frozen) -->
			<div v-if="isNotFound" class="mx-auto aspect-square w-full max-w-96">
				<Chummli />
			</div>
			<div
				v-else
				class="relative mx-auto grid size-56 place-items-center motion-safe:animate-fade-in"
				aria-hidden="true"
			>
				<Icon
					name="dot:peach-2"
					class="absolute inset-0 size-full text-peach"
				/>
				<Icon name="activity:ski-snowman" class="relative size-24 text-ink" />
			</div>

			<!-- The big title, then a short line on what to do next -->
			<div class="mx-auto mt-4 max-w-80 space-y-2 text-center">
				<h1 class="type-title">
					{{ isNotFound ? $t("error.pageMissing") : $t("error.frozen") }}
				</h1>
				<p class="text-base text-muted">
					{{
						isNotFound ? $t("error.pageMissingText") : $t("error.frozenText")
					}}
				</p>
			</div>

			<UiActionBar class="mt-auto">
				<UiButton variant="primary" class="w-full" @click="leave('/')">
					{{ $t("error.backToDiscover") }}
				</UiButton>
			</UiActionBar>
		</div>
	</NuxtLayout>
</template>
