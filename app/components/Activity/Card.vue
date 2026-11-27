<script setup lang="ts">
import type { TagType } from "~/components/Ui/Tag.vue";

// Activity card (category pages, calendar): its cover (photo or icon,
// ActivityCover), tags, bold title, date and time
const props = defineProps<{ activity: ActivitySummary }>();

type Tag = { label: string; type: TagType };

// Each tag its own brown tone: status dark, room left light
const STATUS_TAGS: Record<NonNullable<ParticipationStatus>, Tag> = {
	owner: { label: "Yours", type: "dark" },
	accepted: { label: "Joined", type: "brown" },
	pending: { label: "Requested", type: "taupe" },
	declined: { label: "Declined", type: "faded" },
};

// First how much room is left (no limit: open to all; not once it has
// started), then how the logged-in user relates to it ("Yours", "Joined", …)
const tags = computed(() => {
	const { status, full, isOver, max_participants, participantCount } =
		props.activity;
	const list: Tag[] = [];
	if (isOver) {
		// Nothing to join anymore
	} else if (full) list.push({ label: "Full", type: "interest" });
	else if (max_participants === null)
		list.push({ label: "Open to all", type: "beige" });
	else {
		const left = max_participants - participantCount;
		list.push({
			label: `${left} ${left === 1 ? "spot" : "spots"} left`,
			type: "info",
		});
	}
	if (status) list.push(STATUS_TAGS[status]);
	return list;
});
</script>

<template>
	<NuxtLink
		:to="`/activities/${activity.slug}`"
		class="flex hover-grow-card items-center gap-4 rounded-card bg-paper p-2 motion-safe:animate-fade-in"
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
					{{ tag.label }}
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
