<script setup lang="ts">
// Round white settings gear for the header, on the own profile in the
// profile button's spot
</script>

<template>
	<NuxtLink
		to="/settings"
		aria-label="Settings"
		class="group inline-flex size-11 items-center justify-center rounded-full border border-line bg-white text-ink transition-transform duration-300 ease-out focus-visible:outline-2 focus-visible:outline-ink active:scale-105 motion-reduce:transition-none"
	>
		<Icon
			name="lucide:settings"
			class="size-6 transition-transform duration-300 ease-out group-hover:scale-110 motion-reduce:transition-none"
		/>
	</NuxtLink>
</template>
