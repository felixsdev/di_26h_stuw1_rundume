<script setup lang="ts">
// Read-only mood level (activity page), on one row: the mood's icon and
// label, then a mood-track pill with one segment per level, mood-fill up to
// the value, the rest mood-empty. MoodScale is the editable version (form)
defineProps<{ label: string; icon: string; value: number }>();
</script>

<template>
	<div class="flex items-center gap-4">
		<p class="flex w-28 shrink-0 items-center gap-2 text-base font-medium">
			<Icon :name="icon" class="size-5 shrink-0" />
			{{ label }}
		</p>
		<div
			class="flex flex-1 gap-1 rounded-full bg-mood-track p-1"
			role="img"
			:aria-label="`${label}: ${value} of ${MOOD_MAX}`"
		>
			<span
				v-for="step in MOOD_STEPS"
				:key="step"
				class="h-5 flex-1 rounded-full"
				:class="step <= value ? 'bg-mood-fill' : 'bg-mood-empty'"
			/>
		</div>
	</div>
</template>
