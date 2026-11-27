<script setup lang="ts">
// One row of the "When" card in the activity form (inside <UiFieldGroup>):
// icon, small label, the value in words (or a muted hint). A native date or
// time input lies over the row, invisible, so the phone's own picker opens.
// Something to the right (a remove button) goes in the default slot.
// Docs: https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/showPicker
// Usage: <ActivityWhenField v-model="date" type="date" icon="nav:calendar" label="Date" />
defineOptions({ inheritAttrs: false });
const props = defineProps<{
	type: "date" | "time";
	icon: string;
	label: string;
	// Shown while empty
	placeholder: string;
	// Shown after the value, e.g. "next day"
	note?: string;
}>();
const model = defineModel<string>({ required: true });

const shown = computed(() =>
	!model.value
		? props.placeholder
		: props.type === "date"
			? formatDayKey(model.value)
			: model.value,
);

// Desktop browsers open the picker only from their small icon, so a click
// anywhere on the row opens it. Not supported or not allowed: the input
// still takes the click itself
const openPicker = (event: MouseEvent) => {
	try {
		(event.currentTarget as HTMLInputElement).showPicker();
	} catch {}
};
</script>

<template>
	<div class="flex items-center gap-2">
		<label
			class="group/field relative flex min-w-0 flex-1 items-center gap-4 py-3"
		>
			<Icon :name="icon" class="size-6 shrink-0 text-ink" aria-hidden="true" />
			<span class="min-w-0 flex-1">
				<span
					class="block text-sm text-muted transition-colors duration-300 group-focus-within/field:text-ink"
				>
					{{ label }}
				</span>
				<span
					class="block text-lead tabular-nums"
					:class="model ? 'text-ink' : 'text-muted'"
				>
					{{ shown }}
					<span v-if="model && note" class="text-sm text-muted">
						· {{ note }}
					</span>
				</span>
			</span>
			<input
				v-model="model"
				v-bind="$attrs"
				:type="type"
				class="absolute inset-0 cursor-pointer opacity-0"
				@click="openPicker"
			/>
		</label>
		<slot />
	</div>
</template>
