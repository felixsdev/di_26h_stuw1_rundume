<script setup lang="ts">
// Short safety reminder at the end of every activity page. The whole card
// links to the public tips page (/safety), chevron on the right
</script>

<template>
	<NuxtLink
		to="/safety"
		class="group flex press-card items-center gap-4 rounded-card bg-sand p-4 focus-visible:outline-2 focus-visible:outline-ink"
	>
		<Icon
			name="nav:shield"
			class="size-6 shrink-0 text-ink"
			aria-hidden="true"
		/>
		<div class="min-w-0 flex-1">
			<p class="text-base font-bold">Safety tips</p>
			<p class="text-sm text-muted">
				Meet in a public place and tell someone where you're going.
			</p>
		</div>
		<Icon
			name="nav:chevron-right"
			class="size-5 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
			aria-hidden="true"
		/>
	</NuxtLink>
</template>
