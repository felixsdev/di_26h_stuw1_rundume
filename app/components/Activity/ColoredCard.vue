<script setup lang="ts">
// Activity card in the colored look (so far only on category pages): photo
// spot (white placeholder, activities have no photos yet), tags, bold title,
// time and how many have joined, and a round arrow.
// ActivityCard is the wireframe version for the other pages
const props = defineProps<{ activity: ActivitySummary }>();

const STATUS_TAGS = {
	owner: "Yours",
	accepted: "Joined",
	pending: "Requested",
	declined: "Declined",
} as const;

// First how much room is left (no limit: open to all), then how the
// logged-in user relates to it ("Yours", "Joined", …)
const tags = computed(() => {
	const { status, full, max_participants, participantCount } = props.activity;
	const list: string[] = [];
	if (full) list.push("Full");
	else if (max_participants === null) list.push("Open to all");
	else {
		const left = max_participants - participantCount;
		list.push(`${left} ${left === 1 ? "spot" : "spots"} left`);
	}
	if (status) list.push(STATUS_TAGS[status]);
	return list;
});

// "4/8" with a limit, "4 going" without
const people = computed(() => {
	const { max_participants, participantCount } = props.activity;
	return max_participants === null
		? `${participantCount} going`
		: `${participantCount}/${max_participants}`;
});
</script>

<template>
	<NuxtLink
		:to="`/activities/${activity.slug}`"
		class="flex items-center gap-4 rounded-card bg-gray-50 p-4 text-brown hover-lift"
	>
		<span class="size-16 shrink-0 rounded-card border border-brown/10 bg-gray-50" aria-hidden="true" />
		<span class="min-w-0 flex-1 space-y-1">
			<span v-if="tags.length" class="flex flex-wrap gap-1">
				<span
					v-for="tag in tags"
					:key="tag"
					class="rounded-full bg-cream px-2 py-0.5 text-xs font-semibold"
				>
					{{ tag }}
				</span>
			</span>
			<span
				class="block truncate font-display text-lg leading-tight font-bold"
				:title="activity.name"
			>
				{{ activity.name }}
			</span>
			<span class="block text-sm font-semibold text-gray-500">
				{{ formatWeekdayTime(activity.starts_at, activity.ends_at) }} ·
				{{ people }}
			</span>
		</span>
		<span
			class="grid size-10 shrink-0 place-items-center rounded-full border border-brown/15"
			aria-hidden="true"
		>
			<Icon name="lucide:chevron-right" class="size-5" />
		</span>
	</NuxtLink>
</template>
