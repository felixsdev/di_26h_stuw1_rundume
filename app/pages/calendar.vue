<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts. Stays alive while
// another tab is open (useTabPage)
definePageMeta({ middleware: "auth", keepalive: true, scrollToTop: false });
useTabPage([dataKeys.calendar.key]);

const { t } = useI18n();
useHead({
	title: () => t("calendar.title"),
});

const { activities, error } = await useCalendar();

// Upcoming: soonest first (the API's order). One may start while the page
// is open: it then waits for the Past tab's next load
const upcoming = computed(() =>
	(activities.value ?? []).filter((activity) => !activity.isOver),
);

// Past: the most recent first, a page at a time. Loaded once the tab opens
const {
	activities: pastActivities,
	error: pastError,
	load: loadPast,
	loadMore: loadMorePast,
	hasMore: hasMorePast,
	loadingMore: loadingMorePast,
} = usePastCalendar();
const past = computed(() => pastActivities.value ?? []);
const { run: runMorePast, error: morePastError } = useAction();

// Kept in the URL (?tab=past), so coming back opens the same tab
const tab = useTab(["upcoming", "past"]);
watch(
	tab,
	(value) => {
		if (value === "past") loadPast();
	},
	{ immediate: true },
);
const tabs = computed(() => [
	{ value: "upcoming" as const, label: t("calendar.upcoming") },
	{ value: "past" as const, label: t("calendar.past") },
]);
const shown = computed(
	() => (tab.value === "upcoming" ? upcoming : past).value,
);

// Taken on the server and reused in the browser, so "Today" matches
const now = useNow("calendar");
</script>

<template>
	<div class="space-y-4">
		<NavHeader :title="$t('calendar.title')" />

		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>

		<UiTabs
			v-else-if="activities"
			v-model="tab"
			:label="$t('calendar.activities')"
			:tabs="tabs"
		>
			<UiAlert v-if="tab === 'past' && pastError" type="error">
				{{ apiErrorMessage(pastError) }}
			</UiAlert>
			<UiSkeleton v-else-if="tab === 'past' && !pastActivities" />
			<p v-else-if="shown.length === 0" class="text-base text-muted">
				{{
					tab === "upcoming" ? $t("calendar.noUpcoming") : $t("calendar.noPast")
				}}
			</p>
			<!-- By day, in the tab's order. Past: the next page behind Show more -->
			<ActivityDayList v-else :activities="shown" :now="now">
				<template v-if="tab === 'past'">
					<UiAlert v-if="morePastError" type="error">
						{{ morePastError }}
					</UiAlert>
					<UiButton
						v-if="hasMorePast"
						class="w-full"
						:disabled="loadingMorePast"
						@click="runMorePast(loadMorePast)"
					>
						{{
							loadingMorePast ? $t("common.loading") : $t("calendar.showMore")
						}}
						<Icon name="nav:chevron-down" class="size-5" />
					</UiButton>
				</template>
			</ActivityDayList>
			<UiNudgeCard
				v-if="tab === 'upcoming'"
				to="/"
				:title="$t('calendar.nudgeMore')"
				:text="$t('calendar.nudgeMoreText')"
			/>
			<UiNudgeCard
				v-else
				to="/categories"
				:title="$t('calendar.nudgeNew')"
				:text="$t('calendar.nudgeNewText')"
			/>
		</UiTabs>
		<UiSkeleton v-else />
	</div>
</template>
