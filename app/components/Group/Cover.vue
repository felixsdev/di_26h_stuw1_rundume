<script setup lang="ts">
// A group's cover, round: its photo or its icon on the pastel color, the
// same as an activity (ActivityCover; gray placeholder with neither). Size
// via class
// Usage: <GroupCover :group="group" class="size-14" />
defineProps<{ group: { photo: string | null; icon: string | null } }>();
</script>

<template>
	<ActivityCover
		:photo="group.photo"
		:icon="group.icon"
		class="rounded-pill"
	/>
</template>
