<script setup lang="ts">
// One row in the info card of the activity page: icon on a sand tile, a
// title, an optional muted line below (prop or #detail slot) and an optional pill on the
// right (default slot)
defineProps<{ icon: string; title: string; detail?: string }>();
</script>

<template>
	<div class="flex items-center gap-4 py-2">
		<span
			class="grid size-12 shrink-0 place-items-center rounded-small bg-sand text-ink"
			aria-hidden="true"
		>
			<Icon :name="icon" class="size-6" />
		</span>
		<div class="min-w-0 flex-1">
			<p class="text-base font-bold">{{ title }}</p>
			<div v-if="detail || $slots.detail" class="text-sm text-muted">
				<slot name="detail">{{ detail }}</slot>
			</div>
		</div>
		<slot />
	</div>
</template>
