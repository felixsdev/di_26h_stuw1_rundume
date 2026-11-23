<script setup lang="ts">
// Activity card in the colored look (so far only on category pages): a category
// icon on its blob, tags, bold title, time and how many have joined, and a
// round arrow. ActivityCard is the wireframe version for the other pages.
// category: the one shown in the picture
const props = defineProps<{
	activity: ActivitySummary;
	category: { slug: string; icon: string };
}>();

const STATUS_TAGS = {
	owner: "Yours",
	accepted: "Joined",
	pending: "Requested",
	declined: "Declined",
} as const;

const tags = computed(() => {
	const { status, full, max_participants, participantCount } = props.activity;
	const list: string[] = [];
	if (status) list.push(STATUS_TAGS[status]);
	if (full) list.push("Full");
	// Spots only matter to someone who hasn't joined yet
	else if (max_participants !== null && !status) {
		const left = max_participants - participantCount;
		list.push(`${left} ${left === 1 ? "spot" : "spots"} left`);
	}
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
		class="flex items-center gap-4 rounded-card bg-cream p-4 text-brown hover-lift"
	>
		<CategoryIcon
			:slug="category.slug"
			:icon="category.icon"
			class="size-16 shrink-0"
		/>
		<span class="min-w-0 flex-1 space-y-1">
			<span v-if="tags.length" class="flex flex-wrap gap-1">
				<span
					v-for="tag in tags"
					:key="tag"
					class="rounded-full bg-brown/10 px-2 py-0.5 text-xs font-semibold"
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
			class="grid size-10 shrink-0 place-items-center rounded-full border border-brown/20"
			aria-hidden="true"
		>
			<Icon name="lucide:chevron-right" class="size-5" />
		</span>
	</NuxtLink>
</template>
