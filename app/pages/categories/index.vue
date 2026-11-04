<script setup lang="ts">
const { data: categories, error } = await useFetch("/api/categories");
</script>

<template>
	<main class="p-6">
		<h1 class="text-3xl font-bold">Categories</h1>
		<p v-if="error" class="text-red-600">
			{{ error.message }}
		</p>
		<ul v-else class="mt-4 space-y-2">
			<li v-for="category in categories" :key="category.id">
				<NuxtLink :to="`/categories/${category.slug}`" class="underline">{{
					category.name
				}}</NuxtLink>
			</li>
		</ul>
	</main>
</template>
