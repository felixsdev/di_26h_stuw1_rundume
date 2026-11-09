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
			class="border border-gray-200 bg-gray-100 p-4 text-base"
		>
			{{ error.statusMessage || error.message }}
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
