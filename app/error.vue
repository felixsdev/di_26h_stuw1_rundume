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
	<div class="min-h-dvh bg-gray-50 text-gray-950">
		<!-- Shell copied from app.vue (Nuxt renders this file instead), keep in sync -->
		<main class="space-y-4 px-4 py-6">
			<p class="text-sm text-gray-500">Error {{ error.status }}</p>

			<template v-if="isNotFound">
				<h1 class="text-2xl font-semibold">Page not found</h1>
				<p class="text-base text-gray-950">
					The page you are looking for does not exist or has been moved.
				</p>
			</template>

			<template v-else>
				<h1 class="text-2xl font-semibold">Something went wrong</h1>
				<UiAlert type="error">
					An unexpected error occurred. Please try again later.
				</UiAlert>
			</template>

			<UiButton
				class="w-full"
				@click="goHome"
			>
				Back to Discover
			</UiButton>
		</main>
	</div>
</template>
