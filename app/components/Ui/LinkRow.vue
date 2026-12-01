<script setup lang="ts">
// Full-width link row (e.g. "Show activity" in the chat popup): label on a
// paper card, chevron right. Like every row with a chevron: a press shrinks
// it, hover moves the chevron right
defineProps<{ to: string }>();
</script>

<template>
	<NuxtLink
		:to="to"
		class="group flex min-h-12 press-card items-center justify-between gap-4 rounded-card bg-paper p-4 text-base font-medium focus-visible:outline-2 focus-visible:outline-ink"
	>
		<span><slot /></span>
		<Icon
			name="nav:chevron-right"
			class="size-5 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
			aria-hidden="true"
		/>
	</NuxtLink>
</template>
