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
	<header class="flex items-center gap-4">
		<NavBackButton v-if="back" :to="back" class="shrink-0" />
		<!-- Long titles stay on one line and end in "…"; the full text shows on hover -->
		<h1
			v-if="title"
			:title="title"
			class="flex min-w-0 items-center gap-2 text-2xl font-semibold"
		>
			<Icon v-if="icon" :name="`category:${icon}`" class="size-6 shrink-0" />
			<span class="truncate">{{ title }}</span>
		</h1>
		<NavProfileButton v-if="profile" class="ml-auto shrink-0" />
	</header>
</template>
