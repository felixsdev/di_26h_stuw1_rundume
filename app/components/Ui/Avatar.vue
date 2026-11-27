<script setup lang="ts">
// Round avatar (or square): the profile photo, or without one the first letter of the
// username on one of the blob colors, always the same per name
// (utils/avatar.ts). Size via class, the letter scales with it (text size
// from the parent). square: rounded-small like the icon tiles of the info
// rows (organizer on the activity page)
const props = defineProps<{
	name: string;
	photo?: string | null;
	square?: boolean;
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
		class="inline-block shrink-0 bg-gray object-cover"
		:class="square ? 'rounded-small' : 'rounded-pill'"
	/>
	<span
		v-else
		class="inline-grid shrink-0 place-items-center font-bold text-ink"
		:class="[color, square ? 'rounded-small' : 'rounded-pill']"
		aria-hidden="true"
	>
		{{ letter }}
	</span>
</template>
