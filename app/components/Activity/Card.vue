<script setup lang="ts">
// Activity card (category pages, calendar): its photo (gray placeholder
// without one), tags, bold title, date and time, and a round arrow
const props = defineProps<{ activity: ActivitySummary }>();

const STATUS_TAGS = {
	owner: "Yours",
	accepted: "Joined",
	pending: "Requested",
	declined: "Declined",
} as const;

// First how much room is left (no limit: open to all; not once it has
// started), then how the logged-in user relates to it ("Yours", "Joined", …)
const tags = computed(() => {
	const { status, full, isOver, max_participants, participantCount } =
		props.activity;
	const list: string[] = [];
	if (isOver) {
		// Nothing to join anymore
	} else if (full) list.push("Full");
	else if (max_participants === null) list.push("Open to all");
	else {
		const left = max_participants - participantCount;
		list.push(`${left} ${left === 1 ? "spot" : "spots"} left`);
	}
	if (status) list.push(STATUS_TAGS[status]);
	return list;
});
</script>

<template>
	<NuxtLink
		:to="`/activities/${activity.slug}`"
		class="flex hover-grow-card items-center gap-4 rounded-card bg-white p-4"
	>
		<!-- Photo as high as the text block: tag row 24 + title 24 + time 20
		     + two 4px gaps = 76 (size-19), without tags 48 (size-12) -->
		<img
			v-if="activity.photo"
			:src="activity.photo"
			alt=""
			loading="lazy"
			class="shrink-0 rounded-small bg-gray object-cover"
			:class="tags.length ? 'size-19' : 'size-12'"
		/>
		<span
			v-else
			class="shrink-0 rounded-small bg-gray"
			:class="tags.length ? 'size-19' : 'size-12'"
			aria-hidden="true"
		/>
		<span class="min-w-0 flex-1 space-y-1">
			<span v-if="tags.length" class="flex gap-1 overflow-hidden">
				<UiTag v-for="tag in tags" :key="tag">{{ tag }}</UiTag>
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
		<span
			class="grid size-10 shrink-0 place-items-center rounded-full border border-line text-ink"
			aria-hidden="true"
		>
			<Icon name="lucide:chevron-right" class="size-5" />
		</span>
	</NuxtLink>
</template>
