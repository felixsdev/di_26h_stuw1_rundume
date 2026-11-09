<script setup lang="ts">
const route = useRoute();

// Getter URL so the data reloads when navigating between categories
const { data: category, error } = await useFetch(
	() => `/api/categories/${route.params.slug}`,
);

// Getter so the title updates once the data has loaded
useHead({
	title: () => category.value?.name,
});
</script>

<template>
	<main class="space-y-4 px-4 py-6">
		<NavHeader
			:title="category?.name"
			:icon="category?.icon ? `lucide:${category.icon}` : undefined"
			back="/categories"
		/>

		<p v-if="error" class="border border-gray-200 bg-gray-100 p-4 text-base">
			{{ error.statusMessage || error.message }}
		</p>

		<template v-else-if="category">
			<p v-if="category.activities.length === 0" class="text-sm text-gray-500">
				No activities in this category yet.
			</p>
			<ul v-else class="space-y-2">
				<li v-for="activity in category.activities" :key="activity.id">
					<CardActivity :name="activity.name" :slug="activity.slug" />
				</li>
			</ul>
		</template>
	</main>
</template>
