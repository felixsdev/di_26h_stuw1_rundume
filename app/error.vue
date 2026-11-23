<script setup lang="ts">
import type { NuxtError } from "#app";

// Rendered by Nuxt instead of app.vue whenever an error is thrown
const props = defineProps<{ error: NuxtError }>();

const isNotFound = computed(() => props.error.status === 404);

// Getter so the title follows the error, like on every other page
useHead({
	title: () => (isNotFound.value ? "Page not found" : "Error"),
});

// Clear the error state and leave the error page
const goHome = () => clearError({ redirect: "/" });
</script>

<template>
	<!-- Nuxt renders this file instead of app.vue, so it uses the layout itself -->
	<NuxtLayout>
		<div class="space-y-4">
			<NavHeader />
			<UiPageTitle
				:title="isNotFound ? 'Page not found' : 'Something went wrong'"
				:subtitle="`Error ${error.status}`"
			/>

			<p v-if="isNotFound" class="text-base">
				The page you are looking for does not exist or has been moved.
			</p>
			<UiAlert v-else type="error">
				An unexpected error occurred. Please try again later.
			</UiAlert>

			<UiActionBar>
				<UiButton variant="primary" class="w-full shadow-lg" @click="goHome">
					Back to Discover
				</UiButton>
			</UiActionBar>
		</div>
	</NuxtLayout>
</template>
