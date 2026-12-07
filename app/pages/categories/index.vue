<script setup lang="ts">
// Stays alive while another tab is open (useTabPage)
definePageMeta({ keepalive: true, scrollToTop: false });
useTabPage([dataKeys.categories.key]);

// Tilted cards in two staggered columns (desktop: three, the middle one
// lower, so the cards stay about as big as on a phone)
// Category names in the app's language
const categoryName = useCategoryName();
const sortCategories = useSortCategories();
const { categories, error } = await useCategories();
// Per category the number of upcoming activities (no header filters on this
// page). Most first; ties alphabetical in the app's language (sort is
// stable, so the name order from sortCategories stays within a count)
const sorted = computed(() =>
	sortCategories(categories.value ?? [])
		.map((category) => ({
			...category,
			count: category.activities.length,
		}))
		.sort((a, b) => b.count - a.count),
);

const { t } = useI18n();
useHead({
	title: () => t("nav.categories"),
});

// Cycles through the cards, so they look hand-placed
const tilts = ["-rotate-1", "rotate-[0.5deg]", "rotate-1", "-rotate-[0.5deg]"];
</script>

<template>
	<div class="space-y-4">
		<NavHeader :title="$t('nav.categories')" />

		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>
		<UiSkeleton v-else-if="!categories" variant="grid" />
		<p v-else-if="categories.length === 0" class="text-base text-muted">
			{{ $t("categories.empty") }}
		</p>
		<!-- Right column sits lower (desktop: the middle one); pb-8 makes
		     room for its last card -->
		<ul v-else class="grid grid-cols-2 gap-4 pb-8 lg:grid-cols-3">
			<li
				v-for="(category, index) in sorted"
				:key="category.id"
				class="even:translate-y-8 lg:even:translate-y-0 lg:[&:nth-child(3n+2)]:translate-y-8"
			>
				<CategoryCard
					:name="categoryName(category)"
					:slug="category.slug"
					:icon="category.icon"
					:upcoming="category.count"
					:class="tilts[index % tilts.length]"
				/>
			</li>
		</ul>
	</div>
</template>
