<script setup lang="ts">
import type { NuxtError } from "#app";

// Rendered by Nuxt instead of app.vue whenever an error is thrown
const props = defineProps<{ error: NuxtError }>();

const isNotFound = computed(() => props.error.status === 404);
const title = computed(() =>
	isNotFound.value ? "Page not found" : "Something went wrong",
);

// The same title in the tab and the header, following the error
useHead({ title });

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
				<p class="type-label">Error {{ error.status }}</p>
				<h2 class="type-section">
					{{ isNotFound ? "Looks like you took a wrong turn." : "Our side froze up." }}
				</h2>
				<p v-if="isNotFound" class="text-base text-muted">
					This page does not exist or has been moved. Maybe the activity
					ended or the link has a typo.
				</p>
			</div>
			<UiAlert v-if="!isNotFound" type="error">
				An unexpected error occurred. Please try again in a moment.
			</UiAlert>

			<UiActionBar>
				<UiButton variant="primary" class="w-full" @click="leave('/')">
					<Icon name="nav:discover" class="size-5" aria-hidden="true" />
					Back to Discover
				</UiButton>
				<UiButton class="w-full" @click="leave('/categories')">
					<Icon name="nav:categories" class="size-5" aria-hidden="true" />
					Browse categories
				</UiButton>
			</UiActionBar>
		</div>
	</NuxtLayout>
</template>
