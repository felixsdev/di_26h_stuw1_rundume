<script setup lang="ts">
// Title with the category icon on its left, below it the location and date
// pills (like Discover's header) and a list of paper activity cards
// Category names in the app's language
const categoryName = useCategoryName();

const route = useRoute();
// Location and date filters, shared with Discover
const { filter, matches, now, clearFilter } = useActivityFilter();

// Pass a getter, so the data is refetched when the slug changes.
// [slug] matches a single route segment, so it is always a string
const { category, error } = await useCategory(
	() => route.params.slug as string,
);

throwIfNotFound(error);

// Getter so the title updates once the data has loaded
useHead({
	title: () => category.value && categoryName(category.value),
});
// For search results and link previews (CLAUDE/SEO.md)
const { t } = useI18n();
const description = () =>
	category.value &&
	t("seo.categoryDescription", { name: categoryName(category.value) });
useSeoMeta({
	description,
	ogTitle: () => category.value && categoryName(category.value),
	ogDescription: description,
});

// Upcoming activities that pass the filters
const matching = computed(() =>
	(category.value?.activities ?? []).filter(matches),
);

// The first few, the rest behind "Show more"
const PREVIEW = 5;
const showAll = ref(false);
const shown = computed(() =>
	showAll.value ? matching.value : matching.value.slice(0, PREVIEW),
);
const hiddenCount = computed(() => matching.value.length - shown.value.length);

// Upcoming ones the filters hide: /categories counts them too, so say so
const outsideFilter = computed(
	() => (category.value?.activities.length ?? 0) - matching.value.length,
);

// A new filter (or category) starts collapsed again
watch([filter, () => route.params.slug], () => (showAll.value = false));
</script>

<template>
	<div class="space-y-4">
		<NavHeader back="/categories" :title="category && categoryName(category)">
			<!-- The category icon left of the name, row height (size-11) -->
			<template v-if="category" #title>
				<div class="flex min-w-0 items-center gap-2">
					<CategoryIcon
						:slug="category.slug"
						:icon="category.icon"
						class="size-11 shrink-0"
					/>
					<h1 class="min-w-0 truncate type-title">
						{{ categoryName(category) }}
					</h1>
				</div>
			</template>
		</NavHeader>

		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>

		<template v-else-if="category">
			<!-- Location and date pills with their panels (same state as on
			     Discover) -->
			<div class="flex">
				<FilterChips />
			</div>

			<!-- The results, pt-4 sets them apart from the filters -->
			<div class="space-y-3 pt-4">
				<p v-if="category.activities.length === 0" class="text-base text-muted">
					{{ $t("categories.noUpcoming") }}
				</p>
				<!-- Soonest first (the API's order), by day -->
				<ActivityDayList
					v-if="matching.length > 0"
					:activities="shown"
					:now="now"
				>
					<UiButton
						v-if="hiddenCount > 0"
						class="w-full"
						@click="showAll = true"
					>
						{{ $t("categories.showMore", { count: hiddenCount }) }}
						<Icon name="nav:chevron-down" class="size-5" />
					</UiButton>
				</ActivityDayList>
				<!-- The ones the filters hide, read out when a filter changes
				     the count -->
				<div v-if="outsideFilter > 0" class="space-y-3">
					<p class="text-base text-muted" aria-live="polite">
						{{ $t("categories.outsideFilter", outsideFilter) }}
					</p>
					<UiButton class="w-full" @click="clearFilter">
						{{ $t("categories.showAll") }}
					</UiButton>
				</div>
			</div>

			<UiNudgeCard
				to="/activities/new"
				:title="$t('categories.nudgeTitle')"
				:text="$t('categories.nudgeText', { name: categoryName(category) })"
			/>
		</template>
		<UiSkeleton v-else />
	</div>
</template>
