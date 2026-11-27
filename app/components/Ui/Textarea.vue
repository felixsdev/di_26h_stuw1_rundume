<script setup lang="ts">
// Multi-line text field, same card and label as UiInput. Other attributes go
// to the <textarea>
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
		<textarea v-model="model" v-bind="$attrs" class="field-text resize-none" />
	</label>
</template>
