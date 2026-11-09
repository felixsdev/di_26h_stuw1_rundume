<script setup lang="ts">
const { data: categories, error } = await useFetch("/api/categories");

useHead({
	title: "Categories",
});
</script>

<template>
	<main class="space-y-4 px-4 py-6">
		<NavHeader title="Categories" />

		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>
		<ul v-else class="space-y-2">
			<li v-for="category in categories" :key="category.id">
				<CategoryCard
					:name="category.name"
					:slug="category.slug"
					:icon="category.icon"
				/>
			</li>
		</ul>
	</main>
</template>
