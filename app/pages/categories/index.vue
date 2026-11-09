<script setup lang="ts">
const { data: categories, error } = await useFetch("/api/categories");

useHead({
	title: "Categories",
});
</script>

<template>
	<main class="space-y-4 px-4 py-6">
		<NavHeader title="Categories" />

		<p
			v-if="error"
			class="border border-red-700 bg-red-100 p-4 text-base text-red-700"
		>
			{{ apiErrorMessage(error) }}
		</p>
		<ul v-else class="space-y-2">
			<li v-for="category in categories" :key="category.id">
				<CardCategory
					:name="category.name"
					:slug="category.slug"
					:icon="category.icon"
				/>
			</li>
		</ul>
	</main>
</template>
