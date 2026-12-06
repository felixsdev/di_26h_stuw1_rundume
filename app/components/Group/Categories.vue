<script setup lang="ts">
// A group's categories as their own section (join view and info page):
// tiles with the icon on its blob, like the category picker, each leads to
// the category page. Edge to edge of the page, scrolls sideways. Nothing
// without categories
// Category names in the app's language
const categoryName = useCategoryName();
const props = defineProps<{ categories: CategorySummary[] }>();
// Alphabetical in the app's language
const sortCategories = useSortCategories();
const sorted = computed(() => sortCategories(props.categories));
</script>

<template>
	<section v-if="categories.length" class="space-y-3">
		<h2 class="type-section">
			{{ $t("group.category", categories.length) }}
		</h2>
		<ul
			class="-mx-4 -my-1 flex scrollbar-none items-center gap-2 overflow-x-auto overflow-y-hidden px-4 py-1"
		>
			<li v-for="category in sorted" :key="category.id" class="shrink-0">
				<CategoryTile
					:slug="category.slug"
					:icon="category.icon"
					:name="categoryName(category)"
					:to="`/categories/${category.slug}`"
				/>
			</li>
		</ul>
	</section>
</template>
