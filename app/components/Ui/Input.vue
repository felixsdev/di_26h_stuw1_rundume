<script setup lang="ts">
// Text field: a paper card with the small label on top and the text below it
// (alone, or one row of a <UiFieldGroup>). Other attributes (type, required,
// maxlength, autocomplete, …) go to the <input>, not to the label around it
defineOptions({ inheritAttrs: false });
defineProps<{ label: string }>();
const model = defineModel<string>({ required: true });
const inGroup = inject(FIELD_GROUP, false);
</script>

<template>
	<label
		class="group/field field-card"
		:class="
			!inGroup &&
			'rounded-card bg-paper px-4 focus-within:outline-2 focus-within:outline-ink'
		"
	>
		<span
			class="block text-sm text-muted transition-colors duration-300 group-focus-within/field:text-ink"
			>{{ label }}</span
		>
		<input v-model="model" v-bind="$attrs" class="field-text" />
	</label>
</template>
