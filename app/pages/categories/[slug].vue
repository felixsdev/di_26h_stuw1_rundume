<script setup lang="ts">
// Big title with the category icon, filter chips for the other categories of
// its activities, a list of white activity cards

const route = useRoute();
// Header filters (location, date), shared with Discover and /categories
const { matches } = useActivityFilter();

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

// Upcoming activities that pass the header filters
const matching = computed(() =>
	(category.value?.activities ?? []).filter(matches),
);

// Chips: the other categories of the matching activities, most used first
// (ties alphabetical). null = All
const filter = ref<string | null>(null);
const chips = computed(() => {
	const counts = new Map<string, { chip: CategorySummary; count: number }>();
	for (const activity of matching.value) {
		for (const other of activity.categories) {
			if (other.slug === category.value?.slug) continue;
			const entry = counts.get(other.slug) ?? { chip: other, count: 0 };
			entry.count++;
			counts.set(other.slug, entry);
		}
	}
	return [...counts.values()]
		.sort((a, b) => b.count - a.count || a.chip.name.localeCompare(b.chip.name))
		.map((entry) => entry.chip);
});

// A chip the header filters took away counts as All
const chipFilter = computed(() =>
	chips.value.some((chip) => chip.slug === filter.value) ? filter.value : null,
);

const filtered = computed(() =>
	matching.value.filter(
		(activity) =>
			!chipFilter.value ||
			activity.categories.some((other) => other.slug === chipFilter.value),
	),
);

// The first few, the rest behind "Show more"
const PREVIEW = 5;
const showAll = ref(false);
const shown = computed(() =>
	showAll.value ? filtered.value : filtered.value.slice(0, PREVIEW),
);
const hiddenCount = computed(() => filtered.value.length - shown.value.length);

// A new filter (or category) starts collapsed again
watch([filter, () => route.params.slug], () => (showAll.value = false));
watch(
	() => route.params.slug,
	() => (filter.value = null),
);
</script>

<template>
	<div class="space-y-4">
		<NavHeader back="/categories" filters />

		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>

		<template v-else-if="category">
			<UiPageTitle
				:title="category.name"
				:subtitle="`${filtered.length} upcoming ${filtered.length === 1 ? 'event' : 'events'}`"
			>
				<CategoryIcon
					:slug="category.slug"
					:icon="category.icon"
					class="size-24 shrink-0 rotate-3"
				/>
			</UiPageTitle>

			<!-- Scrolls sideways, edge to edge (-mx-4 undoes the page padding) -->
			<ul
				v-if="chips.length"
				class="-mx-4 -my-1 flex scrollbar-none gap-2 overflow-x-auto overflow-y-hidden px-4 py-1"
			>
				<li class="shrink-0">
					<button
						type="button"
						:aria-pressed="chipFilter === null"
						class="chip hover-grow"
						@click="filter = null"
					>
						All
					</button>
				</li>
				<li v-for="chip in chips" :key="chip.id" class="shrink-0">
					<button
						type="button"
						:aria-pressed="chipFilter === chip.slug"
						class="chip pl-1 hover-grow"
						@click="filter = chip.slug"
					>
						<CategoryIcon :slug="chip.slug" :icon="chip.icon" class="size-9" />
						{{ chip.name }}
					</button>
				</li>
			</ul>

			<p v-if="filtered.length === 0" class="pt-4 text-base text-muted">
				{{
					category.activities.length
						? "Nothing here matches your filters."
						: "No upcoming activities in this category."
				}}
			</p>
			<!-- Soonest first (the API's order). pt-4 sets the list apart from the chips -->
			<div v-else class="space-y-6 pt-4">
				<ul class="space-y-2">
					<li v-for="activity in shown" :key="activity.id">
						<ActivityCard :activity="activity" />
					</li>
				</ul>

				<UiButton v-if="hiddenCount > 0" class="w-full" @click="showAll = true">
					Show {{ hiddenCount }} more
					<Icon name="lucide:chevron-down" class="size-5" />
				</UiButton>
			</div>
		</template>
		<UiSkeleton v-else />
	</div>
</template>
