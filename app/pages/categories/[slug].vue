<script setup lang="ts">
const route = useRoute();

// Getter URL so the data reloads when navigating between categories
const { data: category, error } = await useFetch(
	() => `/api/categories/${route.params.slug}`,
);
</script>

<template>
	<main class="p-6">
		<NuxtLink to="/categories" class="text-sm text-sand-500">← All categories</NuxtLink>

		<p v-if="error" class="mt-4 text-red-600">{{ error.statusMessage || error.message }}</p>

		<template v-else-if="category">
			<h1 class="mt-2 text-3xl font-bold">{{ category.name }}</h1>

			<p v-if="category.activities.length === 0" class="mt-4 text-sand-500">
				No activities in this category yet.
			</p>
			<ul v-else class="mt-4 space-y-2">
				<li v-for="activity in category.activities" :key="activity.id">
					{{ activity.name }}
				</li>
			</ul>
		</template>
	</main>
</template>
