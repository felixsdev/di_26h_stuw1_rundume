<script setup lang="ts">
// Full-width link row, e.g. profile settings: label on a paper card, chevron right
defineProps<{ to: string }>();
</script>

<template>
	<NuxtLink
		:to="to"
		class="flex min-h-12 items-center justify-between gap-4 rounded-card bg-paper p-4 text-base font-medium hover-grow-card"
	>
		<span><slot /></span>
		<Icon
			name="lucide:chevron-right"
			class="size-5 shrink-0 text-muted"
			aria-hidden="true"
		/>
	</NuxtLink>
</template>
