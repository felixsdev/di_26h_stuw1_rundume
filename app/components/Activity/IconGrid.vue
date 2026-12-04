<script setup lang="ts">
// All activity icons (activityIcons.ts) to pick one from, 5 per row: paper
// squares, the chosen one ink. For the icon popups (likes, activity cover);
// the parent closes its popup on pick.
// Usage: <ActivityIconGrid :selected="icon" @pick="choose" />
defineProps<{ selected?: string | null }>();
defineEmits<{ pick: [icon: string] }>();

const { activityIcons } = useRuntimeConfig().public;
</script>

<template>
	<div
		class="grid grid-cols-5 gap-2"
		role="group"
		:aria-label="$t('activity.icon')"
	>
		<button
			v-for="icon in activityIcons"
			:key="icon"
			type="button"
			class="grid aspect-square hover-grow cursor-pointer place-items-center rounded-small focus-visible:outline-2 focus-visible:outline-ink"
			:class="selected === icon ? 'bg-ink text-cream' : 'bg-paper text-ink'"
			:aria-pressed="selected === icon"
			:aria-label="$t(`icons.${icon}`)"
			@click="$emit('pick', icon)"
		>
			<Icon :name="`activity:${icon}`" class="size-7" aria-hidden="true" />
		</button>
	</div>
</template>
