<script setup lang="ts">
// A settings section: section heading (like every other section), then its
// UiSettingsRow rows in one paper card with a thin line between them.
// Usage: <UiSettingsGroup title="General"><UiSettingsRow … /></UiSettingsGroup>
defineProps<{ title: string }>();
</script>

<template>
	<section class="space-y-3">
		<h2 class="type-section">{{ title }}</h2>
		<ul class="divide-y divide-line rounded-card bg-paper px-4">
			<slot />
		</ul>
	</section>
</template>
