<script setup lang="ts">
// White card with a black left edge: activities are content, set apart from category tiles.
// Shows when it takes place. Tags show how the logged-in user relates to it,
// and whether it is full
const props = withDefaults(
	defineProps<{
		name: string;
		slug: string;
		status?: ParticipationStatus;
		full?: boolean;
		// UTC times from the API, shown in ACTIVITY_TIMEZONE
		startsAt?: string;
		endsAt?: string | null;
	}>(),
	{ status: null, full: false, startsAt: undefined, endsAt: null },
);

const STATUS_TAGS = {
	owner: { label: "Yours", type: "info" },
	accepted: { label: "Joined", type: "info" },
	pending: { label: "Requested", type: "warning" },
	declined: { label: "Declined", type: "error" },
} as const;

const statusTag = computed(() =>
	props.status ? STATUS_TAGS[props.status] : null,
);
</script>

<template>
	<NuxtLink
		:to="`/activities/${slug}`"
		class="flex items-center justify-between gap-2 border border-l-4 border-gray-200 border-l-gray-950 bg-gray-50 p-4 text-base hover-lift"
	>
		<span class="min-w-0 space-y-1">
			<span class="block">{{ name }}</span>
			<span v-if="startsAt" class="block text-sm text-gray-500">
				{{ formatActivityTime(startsAt, endsAt) }}
			</span>
		</span>
		<span v-if="statusTag || full" class="flex gap-1">
			<UiTag v-if="statusTag" :type="statusTag.type">
				{{ statusTag.label }}
			</UiTag>
			<UiTag v-if="full" type="dark">Full</UiTag>
		</span>
	</NuxtLink>
</template>
