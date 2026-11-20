<script setup lang="ts">
// Top of every page: optional back button, optional icon, page title, profile button on the right.
// icon is a bare category icon name like in the database ("ski-gondel"), the prefix is added here.
// profile: false hides the profile button (e.g. /onboarding, where it would lead back)
withDefaults(
	defineProps<{
		title?: string;
		back?: string;
		icon?: string;
		profile?: boolean;
	}>(),
	{ profile: true },
);
</script>

<template>
	<!-- Keeps the header's row free in the page flow (h-10 like the row), since
	     the header itself is fixed and the page scrolls underneath -->
	<div class="h-10">
		<header class="fixed inset-x-0 top-0 z-10 px-4 pt-6 pb-12">
			<!-- Glass behind the row, fading out towards the bottom: a tint in the
			     page color (--page-bg, set by the layout) and three blur layers,
			     strong to light, each fading out a bit further down, so the blur
			     eases to zero instead of ending in one edge -->
			<div class="absolute inset-0 -z-10" aria-hidden="true">
				<div
					class="absolute inset-0 bg-linear-to-b from-(--page-bg)/60 from-40% to-transparent"
				/>
				<div
					class="absolute inset-0 mask-b-from-30% mask-b-to-60% backdrop-blur-xl backdrop-saturate-150"
				/>
				<div
					class="absolute inset-0 mask-b-from-45% mask-b-to-80% backdrop-blur-md"
				/>
				<div
					class="absolute inset-0 mask-b-from-60% mask-b-to-100% backdrop-blur-xs"
				/>
			</div>
			<div class="flex h-10 items-center gap-4">
				<NavBackButton v-if="back" :to="back" class="shrink-0" />
				<!-- Long titles stay on one line and end in "…"; the full text shows on hover -->
				<h1
					v-if="title"
					:title="title"
					class="flex min-w-0 items-center gap-2 text-2xl font-semibold"
				>
					<Icon
						v-if="icon"
						:name="`category:${icon}`"
						class="size-6 shrink-0"
					/>
					<span class="truncate">{{ title }}</span>
				</h1>
				<NavProfileButton v-if="profile" class="ml-auto shrink-0" />
			</div>
		</header>
	</div>
</template>
