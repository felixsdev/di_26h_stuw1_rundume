<script setup lang="ts">
const { data: categories, error } = await useFetch("/api/categories");

useHead({
	title: "Categories",
});
</script>

<template>
	<div class="space-y-4">
		<NavHeader title="Categories" />

		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>
		<p v-else-if="categories?.length === 0" class="text-sm text-gray-500">
			No categories yet.
		</p>
		<ul v-else class="space-y-2">
			<li v-for="category in categories" :key="category.id">
				<CategoryCard
					:name="category.name"
					:slug="category.slug"
					:icon="category.icon"
				/>
			</li>
		</ul>
	</div>
</template>
