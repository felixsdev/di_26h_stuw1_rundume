<script setup lang="ts">
// Mood scale drawn as filled segments, same look when viewing and editing.
// With v-model it's an input (tap a segment, arrow keys via hidden radios); with `value` it only shows it.
// The range comes from shared/utils/limits.ts, the same values the API checks
const props = withDefaults(
	defineProps<{ label: string; value?: number; max?: number }>(),
	{ value: undefined, max: MOOD_MAX },
);
const model = defineModel<number>();

const editable = computed(() => props.value === undefined);
const current = computed(() => (editable.value ? model.value : props.value) ?? 0);

// Links the label to the radio group and groups the radios by name
const id = useId();
</script>

<template>
	<div class="space-y-2">
		<div class="flex justify-between text-base text-gray-950">
			<span :id="id">{{ label }}</span>
			<span class="font-semibold">{{ current }} / {{ max }}</span>
		</div>

		<!-- -my-3 + py-3: bigger tap area without changing the layout -->
		<div
			v-if="editable"
			role="radiogroup"
			:aria-labelledby="id"
			class="-my-3 flex gap-1"
		>
			<label
				v-for="step in max"
				:key="step"
				class="flex-1 cursor-pointer py-3 has-focus-visible:outline-2 has-focus-visible:outline-gray-950"
			>
				<input v-model="model" type="radio" :name="id" :value="step" class="sr-only" />
				<span
					class="block h-2 transition-colors duration-300"
					:class="step <= current ? 'bg-gray-950' : 'bg-gray-200'"
				/>
				<span class="sr-only">{{ step }}</span>
			</label>
		</div>
		<div v-else class="flex gap-1" aria-hidden="true">
			<span
				v-for="step in max"
				:key="step"
				class="h-2 flex-1"
				:class="step <= current ? 'bg-gray-950' : 'bg-gray-200'"
			/>
		</div>
	</div>
</template>
