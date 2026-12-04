<script setup lang="ts">
// Date field that looks like <UiInput> (alone or in a <UiFieldGroup>): small
// label, the day below ("Fri 5 Dec 2003", or a muted hint). A tap opens a
// <UiDateWheel> right inside the card, like iOS birthdays; an empty field
// starts at `start`. While open a round ink ✓ closes it, × empties it.
// Usage: <UiDateInput v-model="birthDate" label="Birth date" min="1900-01-01" :max="latestBirthDate()" />
// Dates in the app's language
const { formatDayKey } = useDates();
const props = withDefaults(
	defineProps<{
		label: string;
		min: string;
		max: string;
		// First value when opened empty
		start?: string;
		placeholder?: string;
	}>(),
	{ start: "2000-01-01", placeholder: undefined },
);
const model = defineModel<string>({ required: true });
const inGroup = inject(FIELD_GROUP, false);
const open = ref(false);
const panelId = useId();

const toggle = () => {
	if (!open.value && !model.value)
		model.value =
			props.start > props.max
				? props.max
				: props.start < props.min
					? props.min
					: props.start;
	open.value = !open.value;
};
const clear = () => {
	model.value = "";
	open.value = false;
};

const round =
	"grid size-11 shrink-0 hover-grow cursor-pointer place-items-center rounded-pill focus-visible:outline-2 focus-visible:outline-ink";
</script>

<template>
	<div
		:class="
			!inGroup &&
			'rounded-card bg-paper px-4 focus-within:outline-2 focus-within:outline-ink'
		"
	>
		<div class="flex items-center gap-2">
			<button
				type="button"
				class="group/field field-card min-w-0 flex-1 cursor-pointer text-left outline-none"
				:aria-expanded="open"
				:aria-controls="panelId"
				@click="toggle"
			>
				<span
					class="block type-label transition-colors duration-300 group-focus-visible/field:text-ink"
					>{{ label }}</span
				>
				<span
					class="block text-lead"
					:class="model ? 'text-ink' : 'text-muted'"
				>
					{{
						model
							? formatDayKey(model, true)
							: (placeholder ?? $t("ui.chooseDay"))
					}}
				</span>
			</button>
			<button
				v-if="open"
				type="button"
				:aria-label="$t('common.done')"
				:class="[round, 'bg-ink text-cream']"
				@click="open = false"
			>
				<Icon name="nav:check" class="size-5" aria-hidden="true" />
			</button>
			<button
				v-if="model"
				type="button"
				:aria-label="$t('ui.removeField', { field: label })"
				:class="[round, '-mr-3 text-muted']"
				@click="clear"
			>
				<Icon name="nav:close" class="size-5" aria-hidden="true" />
			</button>
		</div>
		<div v-if="open && model" :id="panelId" class="pb-4">
			<UiDateWheel v-model="model" :min="min" :max="max" />
		</div>
	</div>
</template>
