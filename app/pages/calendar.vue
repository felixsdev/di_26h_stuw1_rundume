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
</script>

<template>
	<div class="space-y-4">
		<NavHeader />
		<UiPageTitle title="Calendar" />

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
			<ul v-else class="space-y-2">
				<li v-for="activity in shown" :key="activity.id">
					<ActivityCard :activity="activity" />
				</li>
			</ul>
		</UiTabs>
		<UiSkeleton v-else />
	</div>
</template>
