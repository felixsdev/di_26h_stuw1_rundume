<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
definePageMeta({ middleware: "auth" });

useHead({
	title: "Calendar",
});

const { activities, error } = await useCalendar();

// Upcoming: soonest first (the API's order)
const upcoming = computed(() =>
	(activities.value ?? []).filter((activity) => !activity.isOver),
);

// Past: the most recent first
const past = computed(() =>
	(activities.value ?? []).filter((activity) => activity.isOver).reverse(),
);

const tab = ref<"upcoming" | "past">("upcoming");
const tabs = [
	{ value: "upcoming" as const, label: "Upcoming" },
	{ value: "past" as const, label: "Past" },
];
const shown = computed(
	() => (tab.value === "upcoming" ? upcoming : past).value,
);

// Taken on the server and reused in the browser, so "Today" matches
const now = useState("calendar-now", () => new Date().toISOString());

// By day under a heading ("Today", "Tomorrow", "Fri 5 Dec"), in the tab's order
const days = computed(() => groupByDay(shown.value, now.value));
</script>

<template>
	<div class="space-y-4">
		<NavHeader title="Calendar" />

		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>

		<UiTabs
			v-else-if="activities"
			v-model="tab"
			label="Activities"
			:tabs="tabs"
		>
			<p v-if="shown.length === 0" class="text-base text-muted">
				{{
					tab === "upcoming" ? "No upcoming activities." : "No past activities."
				}}
			</p>
			<div v-else class="space-y-6">
				<section v-for="day in days" :key="day.heading" class="space-y-3">
					<h2 class="type-section text-ink">{{ day.heading }}</h2>
					<ul class="space-y-2">
						<li v-for="activity in day.activities" :key="activity.id">
							<ActivityCard :activity="activity" />
						</li>
					</ul>
				</section>
			</div>
		</UiTabs>
		<UiSkeleton v-else />
	</div>
</template>
