<script setup lang="ts">
// Read-only mood level (activity page), on one row: the mood's icon and
// label, then a paper pill with one segment per level, ink up to
// the value, the rest sand. MoodSliders is the input (Discover filter, activity form)
defineProps<{ label: string; icon: string; value: number }>();
</script>

<template>
	<div class="flex items-center gap-4">
		<p class="flex w-28 shrink-0 items-center gap-2 text-base font-medium">
			<Icon :name="icon" class="size-5 shrink-0" />
			{{ label }}
		</p>
		<div
			class="flex flex-1 gap-1 rounded-pill bg-paper p-1"
			role="img"
			:aria-label="`${label}: ${value} of ${MOOD_MAX}`"
		>
			<span
				v-for="step in MOOD_STEPS"
				:key="step"
				class="h-5 flex-1 rounded-pill"
				:class="step <= value ? 'bg-ink' : 'bg-sand'"
			/>
		</div>
	</div>
</template>
