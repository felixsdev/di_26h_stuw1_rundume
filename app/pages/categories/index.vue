<script setup lang="ts">
// Colored look: brown page (layout prop), tilted cards in two staggered columns
definePageMeta({
	layout: { name: "default", props: { background: "brown" } },
});

const { categories, error } = await useCategories();

useHead({
	title: "Categories",
});

// Cycles through the cards, so they look hand-placed
const tilts = ["-rotate-2", "rotate-1", "rotate-2", "-rotate-1"];
</script>

<template>
	<div class="space-y-4">
		<NavHeader title="Categories" />

		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>
		<p v-else-if="categories?.length === 0" class="text-sm">
			No categories yet.
		</p>
		<!-- Right column sits lower; pb-8 makes room for its last card -->
		<ul v-else class="grid grid-cols-2 gap-4 pb-8">
			<li
				v-for="(category, index) in categories"
				:key="category.id"
				class="even:translate-y-8"
			>
				<CategoryCard
					:name="category.name"
					:slug="category.slug"
					:icon="category.icon"
					:upcoming="category.upcoming"
					:class="tilts[index % tilts.length]"
				/>
			</li>
		</ul>
	</div>
</template>
