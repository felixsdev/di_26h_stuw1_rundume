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
		class="field-card"
		:class="inGroup ? '-mx-2 rounded-small px-2' : 'rounded-card bg-paper px-4'"
	>
		<span class="block text-sm text-muted">{{ label }}</span>
		<textarea v-model="model" v-bind="$attrs" class="field-text resize-none" />
	</label>
</template>
