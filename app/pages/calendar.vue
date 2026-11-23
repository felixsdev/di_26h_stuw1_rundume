<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
definePageMeta({ middleware: "auth" });

useHead({
	title: "Calendar",
});

const { activities, now, error } = await useCalendar();

// Upcoming: soonest first (the API's order), one group per day
const upcoming = computed(() => {
	const groups: { day: string; heading: string; items: ActivitySummary[] }[] =
		[];
	for (const activity of activities.value ?? []) {
		if (activity.isOver) continue;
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

// Past: the most recent first
const past = computed(() =>
	(activities.value ?? []).filter((activity) => activity.isOver).reverse(),
);
</script>

<template>
	<div class="space-y-4">
		<NavHeader />
		<UiPageTitle title="Calendar" />

		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>

		<div v-else-if="activities" class="space-y-8">
			<section class="space-y-4">
				<h2 class="font-display text-section font-bold text-brown">Upcoming</h2>
				<p v-if="upcoming.length === 0" class="text-base text-muted">
					No upcoming activities.
				</p>
				<div v-for="group in upcoming" :key="group.day" class="space-y-2">
					<h3 class="text-sm font-medium text-muted">{{ group.heading }}</h3>
					<ul class="space-y-2">
						<li v-for="activity in group.items" :key="activity.id">
							<ActivityCard :activity="activity" />
						</li>
					</ul>
				</div>
			</section>

			<section class="space-y-4">
				<h2 class="font-display text-section font-bold text-brown">Past</h2>
				<p v-if="past.length === 0" class="text-base text-muted">
					No past activities.
				</p>
				<ul v-else class="space-y-2">
					<li v-for="activity in past" :key="activity.id">
						<ActivityCard :activity="activity" />
					</li>
				</ul>
			</section>
		</div>
	</div>
</template>
