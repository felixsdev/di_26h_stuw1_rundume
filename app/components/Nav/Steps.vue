<script setup lang="ts">
// Top of a signup / onboarding step: back on the left, one short bar per step
// (done and current ink, later ones sand), then "2 of 4" or a slot on the right:
// only ever Skip, on a step that can be skipped. In the page flow, not fixed like NavHeader.
// back: where to go without in-app history (see NavBackButton); left out on
// the first step (an empty spot keeps the bars in place)
// Usage: <NavSteps :step="2" :total="4" back="/onboarding" />
defineProps<{ step: number; total: number; back?: string }>();
</script>

<template>
	<div class="flex h-11 items-center gap-4">
		<NavBackButton v-if="back" :to="back" class="shrink-0" />
		<span v-else class="size-11 shrink-0" aria-hidden="true" />
		<ol class="flex flex-1 gap-2" :aria-label="`Step ${step} of ${total}`">
			<li
				v-for="index in total"
				:key="index"
				class="h-1.5 flex-1 rounded-pill transition-colors duration-300 motion-reduce:transition-none"
				:class="index <= step ? 'bg-ink' : 'bg-sand'"
				:aria-current="index === step ? 'step' : undefined"
			/>
		</ol>
		<div class="shrink-0">
			<slot>
				<span class="text-sm text-muted" aria-hidden="true">
					{{ step }} of {{ total }}
				</span>
			</slot>
		</div>
	</div>
</template>
