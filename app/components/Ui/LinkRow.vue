<script setup lang="ts">
// Full-width link row, e.g. profile settings: plain label in a bordered card
defineProps<{ to: string }>();
</script>

<template>
	<NuxtLink
		:to="to"
		class="flex items-center justify-between border border-gray-200 p-4 text-base transition-shadow duration-300 hover:shadow-lg"
	>
		<span><slot /></span>
		<span aria-hidden="true">→</span>
	</NuxtLink>
</template>
