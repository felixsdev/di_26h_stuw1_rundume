<script setup lang="ts">
// Full-width link row, e.g. profile settings: plain label in a bordered card
defineProps<{ to: string }>();
</script>

<template>
	<NuxtLink
		:to="to"
		class="flex items-center justify-between border border-gray-200 p-4 text-base hover-lift"
	>
		<span><slot /></span>
		<Icon
			name="lucide:arrow-right"
			class="size-4 shrink-0"
			aria-hidden="true"
		/>
	</NuxtLink>
</template>
