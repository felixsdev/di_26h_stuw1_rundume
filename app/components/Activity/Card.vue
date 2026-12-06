<script setup lang="ts">
// Activity card (category pages, calendar): its cover (photo or icon,
// ActivityCover), tags, bold title, date and time
// Dates in the app's language
const { formatActivityTime } = useDates();
const props = defineProps<{ activity: ActivitySummary }>();

// First how much room is left, then how the logged-in user relates to it
// ("Yours", "Joined", …), see activityTags.ts
const tags = computed(() =>
	[roomTag(props.activity), statusTag(props.activity.status)].filter(
		(tag) => tag !== null,
	),
);
</script>

<template>
	<NuxtLink
		:to="`/activities/${activity.slug}`"
		class="flex hover-grow-card items-center gap-4 rounded-card bg-paper p-2 focus-visible:outline-2 focus-visible:outline-ink motion-safe:animate-fade-in"
	>
		<!-- Photo a bit taller than the text block (76, without tags 48), so it
		     reads as its own element instead of a line-height match -->
		<ActivityCover
			:photo="activity.photo"
			:icon="activity.icon"
			class="rounded-small"
			:class="tags.length ? 'size-24' : 'size-16'"
		/>
		<span class="min-w-0 flex-1 space-y-1">
			<span v-if="tags.length" class="flex gap-1 overflow-hidden">
				<UiTag v-for="tag in tags" :key="tag.label" :type="tag.type">
					{{
						tag.count === undefined ? $t(tag.label) : $t(tag.label, tag.count)
					}}
				</UiTag>
			</span>
			<span
				class="block truncate text-base font-bold text-ink"
				:title="activity.name"
			>
				{{ activity.name }}
			</span>
			<span class="block truncate text-sm text-muted">
				{{ formatActivityTime(activity.starts_at, activity.ends_at) }}
			</span>
		</span>
	</NuxtLink>
</template>
