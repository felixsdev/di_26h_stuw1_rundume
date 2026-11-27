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
		class="field-card"
		:class="inGroup ? '-mx-2 rounded-small px-2' : 'rounded-card bg-paper px-4'"
	>
		<span class="block text-sm text-muted">{{ label }}</span>
		<input v-model="model" v-bind="$attrs" class="field-text" />
	</label>
</template>
