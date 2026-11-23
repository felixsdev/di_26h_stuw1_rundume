<script setup lang="ts">
// Big page title below the header row (which only holds back/close and
// profile): display font title, optional subtitle, and an optional picture
// on the right (slot, e.g. a CategoryIcon).
// dark: light text for the dark /categories page
defineProps<{ title: string; subtitle?: string; dark?: boolean }>();
</script>

<template>
	<div class="flex items-start gap-4">
		<div class="min-w-0 flex-1 space-y-1 pt-2">
			<h1
				class="font-display text-title font-bold wrap-break-word"
				:class="dark ? 'text-cream' : 'text-brown'"
			>
				{{ title }}
			</h1>
			<p
				v-if="subtitle"
				class="text-base"
				:class="dark ? 'text-sand' : 'text-muted'"
			>
				{{ subtitle }}
			</p>
		</div>
		<slot />
	</div>
</template>
