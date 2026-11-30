<script setup lang="ts">
// Big title with the category icon, below it the location pill and a row of
// date chips, then a list of paper activity cards

const route = useRoute();
// Location and date filters, shared with Discover
const { filter, matches, pickWhen, now } = useActivityFilter();

// Pass a getter, so the data is refetched when the slug changes.
// [slug] matches a single route segment, so it is always a string
const { category, error } = await useCategory(
	() => route.params.slug as string,
);

throwIfNotFound(error, "Category not found");

// Getter so the title updates once the data has loaded
useHead({
	title: () => category.value?.name,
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

// The shown ones by day under a heading ("Today", "Tomorrow", "Fri 5 Dec")
const days = computed(() => groupByDay(shown.value, now.value));

// A new filter (or category) starts collapsed again
watch([filter, () => route.params.slug], () => (showAll.value = false));
</script>

<template>
	<div class="space-y-4">
		<NavHeader back="/categories" :title="category?.name" />

		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>

		<template v-else-if="category">
			<!-- The category icon, big, on the right (the name is in the header) -->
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
							{{ preset.value === null ? "All" : preset.label }}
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
							? "Nothing here matches your filters."
							: "No upcoming activities in this category."
					}}
				</p>
				<!-- Soonest first (the API's order), one section per day -->
				<div v-else class="space-y-6">
					<section
						v-for="day in days"
						:key="day.heading"
						class="space-y-3"
					>
						<h2 class="type-section text-ink">{{ day.heading }}</h2>
						<ul class="space-y-2">
							<li v-for="activity in day.activities" :key="activity.id">
								<ActivityCard :activity="activity" />
							</li>
						</ul>
					</section>

					<UiButton
						v-if="hiddenCount > 0"
						class="w-full"
						@click="showAll = true"
					>
						Show {{ hiddenCount }} more
						<Icon name="nav:chevron-down" class="size-5" />
					</UiButton>
				</div>
			</div>
		</template>
		<UiSkeleton v-else />
	</div>
</template>
