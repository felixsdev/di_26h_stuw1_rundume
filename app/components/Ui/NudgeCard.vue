<script setup lang="ts">
// A soft hint at the end of a list that points somewhere new ("Want more?
// Find new activities near you"): dashed paper card, bold title, muted line,
// arrow on the right. Like rows with a chevron: a press shrinks it, hover
// moves the arrow right
defineProps<{ to: string; title: string; text: string }>();
</script>

<template>
	<NuxtLink
		:to="to"
		class="group flex press-card items-center gap-4 rounded-card border-2 border-dashed border-muted/40 bg-paper p-4 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
	>
		<div class="min-w-0 flex-1">
			<p class="text-base font-bold">{{ title }}</p>
			<p class="text-sm text-muted">{{ text }}</p>
		</div>
		<Icon
			name="nav:back"
			class="size-5 shrink-0 rotate-180 text-ink transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
			aria-hidden="true"
		/>
	</NuxtLink>
</template>
