<script setup lang="ts">
// Read-only mood level in the colored look (activity page): label, then a
// pill track with one segment per level, filled up to the value (brown with
// the mood's icon), the rest cream. MoodScale is the wireframe version
// (form, editable)
defineProps<{ label: string; icon: string; value: number }>();
</script>

<template>
	<div class="space-y-2">
		<p class="text-lg font-bold">{{ label }}</p>
		<div
			class="flex gap-1 rounded-full bg-brown/50 p-1"
			role="img"
			:aria-label="`${label}: ${value} of ${MOOD_MAX}`"
		>
			<span
				v-for="step in MOOD_STEPS"
				:key="step"
				class="grid h-10 flex-1 place-items-center rounded-full"
				:class="step <= value ? 'bg-brown text-cream' : 'bg-cream'"
			>
				<Icon v-if="step <= value" :name="icon" class="size-5" />
			</span>
		</div>
	</div>
</template>
