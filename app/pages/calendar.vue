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
				<h2 class="font-display text-section font-bold text-ink">Upcoming</h2>
				<p v-if="upcoming.length === 0" class="text-base text-muted">
					No upcoming activities.
				</p>
				<ul v-else class="space-y-2">
					<li v-for="activity in upcoming" :key="activity.id">
						<ActivityCard :activity="activity" />
					</li>
				</ul>
			</section>

			<section class="space-y-4">
				<h2 class="font-display text-section font-bold text-ink">Past</h2>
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
