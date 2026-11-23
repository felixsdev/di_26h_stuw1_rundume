<script setup lang="ts">
// Colored look: brown page (layout prop), tilted cards in two staggered columns
definePageMeta({
	layout: { name: "default", props: { background: "brown" } },
});

const { categories, error } = await useCategories();

// Most upcoming activities first; ties stay alphabetical (the API sorts by name).
// Sorted here, so the activity form keeps its alphabetical list
const sorted = computed(() =>
	[...(categories.value ?? [])].sort((a, b) => b.upcoming - a.upcoming),
);

useHead({
	title: "Categories",
});

// Cycles through the cards, so they look hand-placed
const tilts = ["-rotate-1", "rotate-[0.5deg]", "rotate-1", "-rotate-[0.5deg]"];
</script>

<template>
	<div class="space-y-4">
		<NavHeader />
		<UiPageTitle
			title="Categories"
			:subtitle="
				categories?.length
					? `${categories.length} ways to find your next event`
					: undefined
			"
		/>

		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>
		<p v-else-if="categories?.length === 0" class="text-sm">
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
					:upcoming="category.upcoming"
					:class="tilts[index % tilts.length]"
				/>
			</li>
		</ul>
	</div>
</template>
