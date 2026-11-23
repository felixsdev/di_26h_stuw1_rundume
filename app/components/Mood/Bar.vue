<script setup lang="ts">
// Read-only mood level in the colored look (activity page), on one row: the
// mood's icon and label, then a pill track with one segment per level, filled
// brown up to the value, the rest cream. MoodScale is the wireframe version
// (form, editable)
defineProps<{ label: string; icon: string; value: number }>();
</script>

<template>
	<div class="flex items-center gap-4">
		<p class="flex w-28 shrink-0 items-center gap-2 text-base font-semibold">
			<Icon :name="icon" class="size-5 shrink-0" />
			{{ label }}
		</p>
		<div
			class="flex flex-1 gap-1 rounded-full bg-brown/50 p-1"
			role="img"
			:aria-label="`${label}: ${value} of ${MOOD_MAX}`"
		>
			<span
				v-for="step in MOOD_STEPS"
				:key="step"
				class="h-5 flex-1 rounded-full"
				:class="step <= value ? 'bg-brown' : 'bg-cream'"
			/>
		</div>
	</div>
</template>
