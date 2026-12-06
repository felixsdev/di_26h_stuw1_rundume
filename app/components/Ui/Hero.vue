<script setup lang="ts">
// Hero at the top of a profile or an activity: the photo (or a gray
// placeholder without one), edge to edge, rounded at the bottom, then the big
// title below it on the page color. An activity without a photo can have an
// icon instead: big and ink in the middle, on the icon's pastel color
// (iconBlob.ts). A profile without a photo passes avatar (the username):
// its letter big on its blob color, like UiAvatar (utils/avatar.ts).
// The page pulls it up to the top of the screen with a negative margin.
// Slots: aside (right of the title, wraps below a long one, e.g. age and
// location tags), default (under the title, e.g. the description)
const props = defineProps<{
	title: string;
	photo?: string | null;
	icon?: string | null;
	avatar?: string;
}>();

const background = computed(() => {
	if (props.photo) return "bg-gray";
	if (props.icon) return iconBlob(props.icon).background;
	if (props.avatar) return avatarColor(props.avatar);
	return "bg-gray";
});
</script>

<template>
	<section class="space-y-1">
		<div
			class="relative -mx-4 mb-4 grid h-80 place-items-center overflow-hidden rounded-b-edge"
			:class="background"
		>
			<!-- The first thing on the page, so it loads right away -->
			<img
				v-if="photo"
				:src="photo"
				alt=""
				fetchpriority="high"
				class="absolute inset-0 size-full object-cover"
			/>
			<Icon
				v-else-if="icon"
				:name="`activity:${icon}`"
				class="size-28 text-ink"
				aria-hidden="true"
			/>
			<!-- 7rem: big avatar letters are the one exception to the type
			     scale (styleguide Type) -->
			<span
				v-else-if="avatar"
				class="font-display text-[7rem] leading-none font-bold text-ink"
				aria-hidden="true"
			>
				{{ avatarLetter(avatar) }}
			</span>
		</div>
		<div class="flex flex-wrap items-center gap-x-3 gap-y-1">
			<h1 class="min-w-0 type-title wrap-break-word">{{ title }}</h1>
			<slot name="aside" />
		</div>
		<slot />
	</section>
</template>
