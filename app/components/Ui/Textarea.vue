<script setup lang="ts">
// Multi-line text field, same look and label as UiInput. Other attributes go
// to the <textarea>
defineOptions({ inheritAttrs: false });
defineProps<{ label: string }>();
const model = defineModel<string>({ required: true });
</script>

<template>
	<label class="block space-y-2">
		<span class="block text-sm font-medium text-ink">{{ label }}</span>
		<textarea v-model="model" v-bind="$attrs" class="field" />
	</label>
</template>
