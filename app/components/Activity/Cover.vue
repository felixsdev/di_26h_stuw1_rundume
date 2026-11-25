<script setup lang="ts">
// An activity's cover: its photo, or its icon (ink) on the icon's pastel color
// (iconBlob.ts), or a gray placeholder with neither. Fills the box the parent
// sizes and rounds (class)
// Usage: <ActivityCover :photo="activity.photo" :icon="activity.icon" class="size-12 rounded-small" />
defineProps<{ photo: string | null; icon: string | null }>();
</script>

<template>
	<img
		v-if="photo"
		:src="photo"
		alt=""
		loading="lazy"
		class="shrink-0 bg-gray object-cover"
	/>
	<span
		v-else
		class="grid shrink-0 place-items-center text-ink"
		:class="icon ? iconBlob(icon).background : 'bg-gray'"
		aria-hidden="true"
	>
		<Icon v-if="icon" :name="`activity:${icon}`" class="size-3/5" />
	</span>
</template>
