<script setup lang="ts">
// One row of the "When" card in the activity form (inside <UiFieldGroup>),
// like the iOS Calendar: the label, then a date pill and a time pill
// ("Fri 5 Dec" "18:00"). A tap on a pill opens its picker right below the
// row (<UiCalendar> or <UiTimeWheel>), a second tap closes it. Only one
// picker in the card is open: the form holds which (v-model:active, e.g.
// "start-date").
// Value: wall time "YYYY-MM-DDTHH:mm". Empty: an "Add" pill (@add).
// invalid: struck through (an end before the start).
// Something to the right (a remove button) goes in the default slot.
// Usage: <ActivityWhenField v-model="startsAt" v-model:active="active" name="start" label="Starts" :min-date="today" />
// Dates in the app's language
const { formatDayKey } = useDates();
const props = defineProps<{
	name: string;
	label: string;
	minDate?: string;
	rangeStart?: string;
	rangeEnd?: string;
	invalid?: boolean;
}>();
const model = defineModel<string>({ required: true });
const active = defineModel<string | null>("active", { required: true });
const emit = defineEmits<{ add: [] }>();

const date = computed(() => model.value.slice(0, 10));
const time = computed(() => model.value.slice(11, 16));

const isOpen = (part: "date" | "time") =>
	active.value === `${props.name}-${part}`;
const toggle = (part: "date" | "time") => {
	active.value = isOpen(part) ? null : `${props.name}-${part}`;
};

const setDate = (value: string) => {
	model.value = `${value}T${time.value}`;
};
const setTime = (value: string) => {
	model.value = `${date.value}T${value}`;
};

const panelId = useId();
const pill =
	"h-11 hover-grow cursor-pointer rounded-pill px-3 text-base tabular-nums focus-visible:outline-2 focus-visible:outline-ink aria-expanded:bg-ink aria-expanded:text-cream";
</script>

<template>
	<div>
		<div class="flex items-center gap-2 py-2">
			<span class="min-w-0 flex-1 truncate text-base font-bold">
				{{ label }}
			</span>
			<template v-if="model">
				<button
					type="button"
					:class="[pill, 'bg-cream', invalid && 'line-through']"
					:aria-expanded="isOpen('date')"
					:aria-controls="panelId"
					:aria-label="
						$t('activity.when.date', { label, date: formatDayKey(date, true) })
					"
					@click="toggle('date')"
				>
					{{ formatDayKey(date) }}
				</button>
				<button
					type="button"
					:class="[pill, 'bg-cream', invalid && 'line-through']"
					:aria-expanded="isOpen('time')"
					:aria-controls="panelId"
					:aria-label="$t('activity.when.time', { label, time })"
					@click="toggle('time')"
				>
					{{ time }}
				</button>
			</template>
			<button
				v-else
				type="button"
				:class="[pill, 'flex items-center gap-1 bg-cream font-bold']"
				@click="emit('add')"
			>
				<Icon name="nav:create" class="size-4" aria-hidden="true" />
				{{ $t("common.add") }}
			</button>
			<slot />
		</div>
		<div
			v-if="model && (isOpen('date') || isOpen('time'))"
			:id="panelId"
			class="pb-4"
		>
			<UiCalendar
				on-paper
				v-if="isOpen('date')"
				:model-value="date"
				:min="minDate"
				:range-start="rangeStart"
				:range-end="rangeEnd"
				@update:model-value="setDate"
			/>
			<UiTimeWheel v-else :model-value="time" @update:model-value="setTime" />
		</div>
	</div>
</template>
