<script setup lang="ts">
// Dark page (layout prop), tilted cream cards in two staggered columns
definePageMeta({
	layout: { name: "default", props: { background: "dark" } },
});

const { categories, error } = await useCategories();
// Header filters (location, date), shared with Discover and category pages
const { matches } = useActivityFilter();

// Per category the number of upcoming activities that pass the header
// filters. Most first; ties stay alphabetical (the API sorts by name).
// Sorted here, so the activity form keeps its alphabetical list
const sorted = computed(() =>
	(categories.value ?? [])
		.map((category) => ({
			...category,
			count: category.activities.filter(matches).length,
		}))
		.sort((a, b) => b.count - a.count),
);

useHead({
	title: "Categories",
});

// Cycles through the cards, so they look hand-placed
const tilts = ["-rotate-1", "rotate-[0.5deg]", "rotate-1", "-rotate-[0.5deg]"];
</script>

<template>
	<div class="space-y-4">
		<NavHeader filters />
		<UiPageTitle title="Categories" subtitle="Browse by topic" dark />

		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>
		<UiSkeleton v-else-if="!categories" variant="grid" />
		<p v-else-if="categories.length === 0" class="text-base text-sand">
			No categories yet.
		</p>
		<!-- Right column sits lower; pb-8 makes room for its last card -->
		<ul v-else class="grid grid-cols-2 gap-4 pb-8">
			<li
				v-for="(category, index) in sorted"
				:key="category.id"
				class="even:translate-y-8"
			>
				<CategoryCard
					:name="category.name"
					:slug="category.slug"
					:icon="category.icon"
					:upcoming="category.count"
					:class="tilts[index % tilts.length]"
				/>
			</li>
		</ul>
	</div>
</template>
