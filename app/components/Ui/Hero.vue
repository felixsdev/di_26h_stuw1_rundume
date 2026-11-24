<script setup lang="ts">
// Photo hero at the top of a profile or an activity: gray placeholder (no
// photos yet), edge to edge, rounded at the bottom, big title at its bottom.
// The page pulls it up to the top of the screen with a negative margin.
// Slots: above (over the title, e.g. the settings gear), suffix (inside the
// title, e.g. the age), default (under the title, e.g. the location)
defineProps<{ title: string }>();
</script>

<template>
	<section
		class="relative -mx-4 flex min-h-80 flex-col justify-end gap-4 rounded-b-card bg-gray px-4 pt-20 pb-6"
	>
		<slot name="above" />
		<div class="space-y-1">
			<h1 class="font-display text-title font-bold wrap-break-word text-ink">
				{{ title }}
				<slot name="suffix" />
			</h1>
			<slot />
		</div>
	</section>
</template>
