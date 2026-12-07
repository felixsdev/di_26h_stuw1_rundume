<script setup lang="ts">
// Title with the category icon on its left, the big icon below it, then the
// location pill, a row of date chips and a list of paper activity cards
// Category names in the app's language
const categoryName = useCategoryName();

const route = useRoute();
// Location and date filters, shared with Discover
const { filter, matches, pickWhen, now } = useActivityFilter();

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
			<!-- The category icon again, big, on the right -->
			<div class="flex justify-end">
				<CategoryIcon
					:slug="category.slug"
					:icon="category.icon"
					class="size-36 shrink-0 rotate-3"
				/>
			</div>

			<!-- Location pill and date chips (same state as the date panel on
			     Discover) -->
			<div class="space-y-3">
				<FilterChips no-date />
				<!-- Scrolls sideways, edge to edge (-mx-4 undoes the page padding) -->
				<ul
					class="-mx-4 -my-1 flex scrollbar-none gap-2 overflow-x-auto overflow-y-hidden px-4 py-1"
				>
					<li
						v-for="preset in DATE_PRESETS"
						:key="preset.label"
						class="shrink-0"
					>
						<button
							type="button"
							:aria-pressed="filter.when === preset.value"
							class="chip hover-grow"
							@click="pickWhen(preset.value)"
						>
							{{ $t(preset.label) }}
						</button>
					</li>
				</ul>
			</div>

			<!-- The results, pt-4 sets them apart from the filters. The empty
			     text is read out when a filter changes it -->
			<div class="space-y-3 pt-4">
				<p
					v-if="matching.length === 0"
					class="text-base text-muted"
					aria-live="polite"
				>
					{{
						category.activities.length
							? $t("categories.noMatch")
							: $t("categories.noUpcoming")
					}}
				</p>
				<!-- Soonest first (the API's order), by day -->
				<ActivityDayList v-else :activities="shown" :now="now">
					<UiButton
						v-if="hiddenCount > 0"
						class="w-full"
						@click="showAll = true"
					>
						{{ $t("categories.showMore", { count: hiddenCount }) }}
						<Icon name="nav:chevron-down" class="size-5" />
					</UiButton>
				</ActivityDayList>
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
