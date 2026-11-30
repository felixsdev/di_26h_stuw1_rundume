<script setup lang="ts">
// On/off switch: a pill track (ink when on, sand when off) with a paper knob
// that slides over. A button with role="switch", so screen readers say
// on/off; label is its name. 44 px touch target around the smaller track.
// Usage: <UiSwitch v-model="on" label="Location" />
defineProps<{ label: string; disabled?: boolean }>();
const on = defineModel<boolean>({ required: true });
</script>

<template>
	<button
		type="button"
		role="switch"
		:aria-checked="on"
		:aria-label="label"
		:disabled="disabled"
		class="group grid h-11 w-14 shrink-0 cursor-pointer place-items-center rounded-pill focus-visible:outline-2 focus-visible:outline-ink disabled:cursor-default"
		@click="on = !on"
	>
		<span
			class="flex h-7 w-12 items-center rounded-pill p-1 transition-colors duration-200 motion-reduce:transition-none"
			:class="on ? 'bg-ink' : 'bg-sand'"
		>
			<span
				class="size-5 rounded-pill bg-paper transition-transform duration-200 ease-out motion-reduce:transition-none"
				:class="on && 'translate-x-5'"
			/>
		</span>
	</button>
</template>
