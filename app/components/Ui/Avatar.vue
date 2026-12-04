<script setup lang="ts">
// Round avatar: the profile photo, or without one the first letter of the
// username on one of the blob colors, always the same per name
// (utils/avatar.ts). Size via class, the letter scales with it (text size
// from the parent)
const props = defineProps<{
	name: string;
	photo?: string | null;
}>();

const color = computed(() => avatarColor(props.name));
const letter = computed(() => avatarLetter(props.name));
</script>

<template>
	<img
		v-if="photo"
		:src="photo"
		alt=""
		loading="lazy"
		class="inline-block shrink-0 rounded-pill bg-gray object-cover"
	/>
	<span
		v-else
		class="inline-grid shrink-0 place-items-center rounded-pill font-bold text-ink"
		:class="color"
		aria-hidden="true"
	>
		{{ letter }}
	</span>
</template>
