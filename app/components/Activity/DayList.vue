<script setup lang="ts">
// Activities by day (Calendar, category pages): a heading per day ("Today",
// "Tomorrow", "Fri 5 Dec", groupByDay) 12 px above its cards, days 24 px
// apart. activities: sorted by start (either way). now: taken on the server
// (useState), so "Today" matches. Default slot: after the last day (e.g.
// "Show more")
// Usage: <ActivityDayList :activities="upcoming" :now="now" />
// Dates in the app's language
const { groupByDay } = useDates();
const props = defineProps<{ activities: ActivitySummary[]; now: string }>();

const days = computed(() => groupByDay(props.activities, props.now));
</script>

<template>
	<div class="space-y-6">
		<section v-for="day in days" :key="day.heading" class="space-y-3">
			<h2 class="type-section">{{ day.heading }}</h2>
			<ul class="space-y-2">
				<li v-for="activity in day.activities" :key="activity.id">
					<ActivityCard :activity="activity" />
				</li>
			</ul>
		</section>
		<slot />
	</div>
</template>
