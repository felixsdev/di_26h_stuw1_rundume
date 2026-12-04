<script setup lang="ts">
import type { NuxtError } from "#app";

// Rendered by Nuxt instead of app.vue whenever an error is thrown
const props = defineProps<{ error: NuxtError }>();

const isNotFound = computed(() => props.error.status === 404);
const { t } = useI18n();
const title = computed(() =>
	isNotFound.value ? t("error.notFound") : t("error.generic"),
);

// The same title in the tab and the header, following the error. <html lang>
// as in app.vue, which this page replaces
const head = useLocaleHead();
useHead({ title, htmlAttrs: { lang: () => head.value.htmlAttrs.lang } });

// Clear the error state and leave the error page
const leave = (to: string) => clearError({ redirect: to });
</script>

<template>
	<!-- Nuxt renders this file instead of app.vue, so it uses the layout itself.
	     Named, since on the client the failed route has no layout to pick -->
	<NuxtLayout name="default">
		<div class="space-y-4">
			<!-- No bell or profile button: the way out is the buttons below -->
			<NavHeader :title="title" :profile="false" />

			<!-- One blob with an activity icon, like the welcome screen: a map
			     when the page is missing, a snowman (frozen) for other errors -->
			<div
				class="relative mx-auto grid size-56 place-items-center motion-safe:animate-fade-in"
				aria-hidden="true"
			>
				<Icon
					:name="isNotFound ? 'dot:sky-blue' : 'dot:peach-2'"
					class="absolute inset-0 size-full"
					:class="isNotFound ? 'text-sky-blue' : 'text-peach'"
				/>
				<Icon
					:name="isNotFound ? 'activity:roadtrip-map' : 'activity:ski-snowman'"
					class="relative size-24 text-ink"
				/>
			</div>

			<div class="space-y-2 text-center">
				<p class="type-label">
					{{ $t("error.code", { status: error.status }) }}
				</p>
				<h2 class="type-section">
					{{ isNotFound ? $t("error.wrongTurn") : $t("error.frozen") }}
				</h2>
				<p v-if="isNotFound" class="text-base text-muted">
					{{ $t("error.notFoundText") }}
				</p>
			</div>
			<UiAlert v-if="!isNotFound" type="error">
				{{ $t("error.unexpected") }}
			</UiAlert>

			<UiActionBar>
				<UiButton variant="primary" class="w-full" @click="leave('/')">
					<Icon name="nav:discover" class="size-5" aria-hidden="true" />
					{{ $t("error.backToDiscover") }}
				</UiButton>
				<UiButton class="w-full" @click="leave('/categories')">
					<Icon name="nav:categories" class="size-5" aria-hidden="true" />
					{{ $t("error.browseCategories") }}
				</UiButton>
			</UiActionBar>
		</div>
	</NuxtLayout>
</template>
