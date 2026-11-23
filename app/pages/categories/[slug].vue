<script setup lang="ts">
// Colored look like /categories: brown page (layout prop), big title with the
// category icon, filter chips for the other categories of its activities,
// cream activity cards grouped by day
definePageMeta({
	layout: { name: "default", props: { background: "brown" } },
});

const route = useRoute();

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

// Taken on the server and reused in the browser, so "Today" matches
const now = useState("category-now", () => new Date().toISOString());

// Chips: the other categories its activities also belong to, most used first
// (ties alphabetical). null = All
const filter = ref<string | null>(null);
const chips = computed(() => {
	const counts = new Map<string, { chip: CategorySummary; count: number }>();
	for (const activity of category.value?.activities ?? []) {
		for (const other of activity.categories) {
			if (other.slug === category.value?.slug) continue;
			const entry = counts.get(other.slug) ?? { chip: other, count: 0 };
			entry.count++;
			counts.set(other.slug, entry);
		}
	}
	return [...counts.values()]
		.sort(
			(a, b) => b.count - a.count || a.chip.name.localeCompare(b.chip.name),
		)
		.map((entry) => entry.chip);
});

const filtered = computed(() =>
	(category.value?.activities ?? []).filter(
		(activity) =>
			!filter.value ||
			activity.categories.some((other) => other.slug === filter.value),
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

// Soonest first (the API's order), one group per day
const days = computed(() => {
	const groups: {
		day: string;
		heading: string;
		items: CategoryActivity[];
	}[] = [];
	for (const activity of shown.value) {
		const day = zurichDateKey(activity.starts_at);
		const last = groups.at(-1);
		if (last?.day === day) last.items.push(activity);
		else
			groups.push({
				day,
				heading: formatDayHeading(activity.starts_at, now.value),
				items: [activity],
			});
	}
	return groups;
});

// Picture on a card: another category of the activity (says more than the
// page's own), or the page's own when it has none
const pictureOf = (activity: CategoryActivity) =>
	activity.categories.find((other) => other.slug !== category.value?.slug) ??
	category.value!;
</script>

<template>
	<div class="space-y-4">
		<NavHeader back="/categories" />

		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>

		<template v-else-if="category">
			<div class="flex items-start gap-4">
				<div class="min-w-0 flex-1 space-y-1 pt-2">
					<h1
						class="font-display text-4xl leading-tight font-bold wrap-break-word"
					>
						{{ category.name }}
					</h1>
					<p class="text-cream/70">
						{{ filtered.length }} upcoming
						{{ filtered.length === 1 ? "event" : "events" }}
					</p>
				</div>
				<CategoryIcon
					:slug="category.slug"
					:icon="category.icon"
					class="size-24 shrink-0 rotate-3"
				/>
			</div>

			<!-- Scrolls sideways, edge to edge (-mx-4 undoes the page padding) -->
			<ul
				v-if="chips.length"
				class="-mx-4 flex gap-2 overflow-x-auto px-4 scrollbar-none"
			>
				<li class="shrink-0">
					<button
						type="button"
						:aria-pressed="filter === null"
						class="h-10 cursor-pointer rounded-full border px-4 text-sm font-semibold transition-colors duration-300"
						:class="
							filter === null
								? 'border-cream bg-cream text-brown'
								: 'border-cream/30 text-cream'
						"
						@click="filter = null"
					>
						All
					</button>
				</li>
				<li v-for="chip in chips" :key="chip.id" class="shrink-0">
					<button
						type="button"
						:aria-pressed="filter === chip.slug"
						class="flex h-10 cursor-pointer items-center gap-2 rounded-full border pr-4 pl-1 text-sm font-semibold whitespace-nowrap transition-colors duration-300"
						:class="
							filter === chip.slug
								? 'border-cream bg-cream text-brown'
								: 'border-cream/30 text-cream'
						"
						@click="filter = chip.slug"
					>
						<CategoryIcon :slug="chip.slug" :icon="chip.icon" class="size-8" />
						{{ chip.name }}
					</button>
				</li>
			</ul>

			<p v-if="filtered.length === 0" class="text-sm text-cream/70">
				No upcoming activities in this category.
			</p>
			<div v-else class="space-y-6">
				<section v-for="group in days" :key="group.day" class="space-y-2">
					<h2 class="font-display text-xl font-bold">{{ group.heading }}</h2>
					<ul class="space-y-2">
						<li v-for="activity in group.items" :key="activity.id">
							<ActivityColoredCard
								:activity="activity"
								:category="pictureOf(activity)"
							/>
						</li>
					</ul>
				</section>

				<button
					v-if="hiddenCount > 0"
					type="button"
					class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-cream/30 p-4 text-sm font-semibold hover-lift"
					@click="showAll = true"
				>
					Show {{ hiddenCount }} more
					<Icon name="lucide:chevron-down" class="size-4" />
				</button>
			</div>
		</template>
	</div>
</template>
