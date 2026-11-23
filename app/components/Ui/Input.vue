<script setup lang="ts">
// Text field with its label above (the `field` style in main.css). Other
// attributes (type, required, maxlength, autocomplete, …) go to the <input>,
// not to the label around it
defineOptions({ inheritAttrs: false });
defineProps<{ label: string }>();
const model = defineModel<string>({ required: true });
</script>

<template>
	<label class="block space-y-2">
		<span class="block text-sm font-medium text-ink">{{ label }}</span>
		<input v-model="model" v-bind="$attrs" class="field" />
	</label>
</template>
