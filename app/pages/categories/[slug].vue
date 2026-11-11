<script setup lang="ts">
const route = useRoute();

// Getter URL so the data reloads when navigating between categories
const { data: category, error } = await useFetch(
	() => `/api/categories/${route.params.slug}`,
);

// A missing category gets the real 404 page (error.vue), like an unknown URL
if (error.value?.status === 404) {
	throw createError({
		status: 404,
		statusText: "Category not found",
		fatal: true,
	});
}

// Getter so the title updates once the data has loaded
useHead({
	title: () => category.value?.name,
});
</script>

<template>
	<div class="space-y-4">
		<NavHeader
			:title="category?.name"
			:icon="category?.icon"
			back="/categories"
		/>

		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>

		<template v-else-if="category">
			<p v-if="category.activities.length === 0" class="text-sm text-gray-500">
				No activities in this category yet.
			</p>
			<ul v-else class="space-y-2">
				<li v-for="activity in category.activities" :key="activity.id">
					<ActivityCard :name="activity.name" :slug="activity.slug" />
				</li>
			</ul>
		</template>
	</div>
</template>
