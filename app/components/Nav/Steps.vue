<script setup lang="ts">
// Top of a signup / onboarding step: back on the left, one short bar per step
// (done and current ink, later ones sand), then "2 of 4" on the right (Skip
// goes above the main button, never up here). In the page flow, not fixed
// like NavHeader.
// back: where to go without in-app history (see NavBackButton); left out on
// the first step (an empty spot keeps the bars in place)
// backDisabled: back looks like a disabled button (sand, muted) and does
// nothing (steps that can't go back: the email code, the profile step)
// Slot "left": a button of its own in place of back
// Usage: <NavSteps :step="2" :total="4" back="/onboarding" />
defineProps<{
	step: number;
	total: number;
	back?: string;
	backDisabled?: boolean;
}>();
</script>

<template>
	<div class="flex h-11 items-center gap-4">
		<slot name="left">
			<button
				v-if="backDisabled"
				type="button"
				:aria-label="$t('common.back')"
				disabled
				class="inline-flex size-11 shrink-0 items-center justify-center rounded-pill bg-sand text-muted"
			>
				<Icon name="nav:back" class="size-6" />
			</button>
			<NavBackButton v-else-if="back" :to="back" class="shrink-0" />
			<span v-else class="size-11 shrink-0" aria-hidden="true" />
		</slot>
		<ol
			class="flex flex-1 gap-2"
			:aria-label="$t('nav.stepOf', { step, total })"
		>
			<li
				v-for="index in total"
				:key="index"
				class="h-1.5 flex-1 rounded-pill transition-colors duration-300 motion-reduce:transition-none"
				:class="index <= step ? 'bg-ink' : 'bg-sand'"
				:aria-current="index === step ? 'step' : undefined"
			/>
		</ol>
		<div class="shrink-0">
			<span class="text-sm text-muted" aria-hidden="true">
				{{ $t("nav.stepShort", { step, total }) }}
			</span>
		</div>
	</div>
</template>
