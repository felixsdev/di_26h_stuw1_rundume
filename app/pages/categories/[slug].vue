<script setup lang="ts">
// Big title with the category icon, below it the location pill and a row of
// date chips, then the count and a list of white activity cards

const route = useRoute();
// Location and date filters, shared with Discover
const { filter, matches, pickWhen } = useActivityFilter();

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

// A new filter (or category) starts collapsed again
watch([filter, () => route.params.slug], () => (showAll.value = false));
</script>

<template>
	<div class="space-y-4">
		<NavHeader back="/categories" />

		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>

		<template v-else-if="category">
			<!-- Big title with the category icon on the right -->
			<UiPageTitle :title="category.name">
				<CategoryIcon
					:slug="category.slug"
					:icon="category.icon"
					class="size-32 shrink-0 rotate-3"
				/>
			</UiPageTitle>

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

			<!-- The results: the count heads the list, pt-4 sets it apart from
			     the filters. The count (or empty text) is read out when a filter
			     changes it -->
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
				<template v-else>
					<p class="text-sm text-muted" aria-live="polite">
						<span class="font-bold text-ink">
							{{ matching.length }}
							{{ matching.length === 1 ? "event" : "events" }}
						</span>
						found
					</p>
					<!-- Soonest first (the API's order) -->
					<div class="space-y-6">
						<ul class="space-y-2">
							<li v-for="activity in shown" :key="activity.id">
								<ActivityCard :activity="activity" />
							</li>
						</ul>

						<UiButton
							v-if="hiddenCount > 0"
							class="w-full"
							@click="showAll = true"
						>
							Show {{ hiddenCount }} more
							<Icon name="lucide:chevron-down" class="size-5" />
						</UiButton>
					</div>
				</template>
			</div>
		</template>
		<UiSkeleton v-else />
	</div>
</template>
