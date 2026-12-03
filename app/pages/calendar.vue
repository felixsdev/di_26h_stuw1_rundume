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

// Kept in the URL (?tab=past), so coming back opens the same tab
const tab = useTab(["upcoming", "past"]);
const tabs = [
	{ value: "upcoming" as const, label: "Upcoming" },
	{ value: "past" as const, label: "Past" },
];
const shown = computed(
	() => (tab.value === "upcoming" ? upcoming : past).value,
);

// Taken on the server and reused in the browser, so "Today" matches
const now = useState("calendar-now", () => new Date().toISOString());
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
			<!-- By day, in the tab's order -->
			<ActivityDayList v-else :activities="shown" :now="now" />
			<UiNudgeCard
				v-if="tab === 'upcoming'"
				to="/"
				title="Want more?"
				text="Find new activities near you"
			/>
			<UiNudgeCard
				v-else
				to="/categories"
				title="Up for something new?"
				text="Browse activities by category"
			/>
		</UiTabs>
		<UiSkeleton v-else />
	</div>
</template>
