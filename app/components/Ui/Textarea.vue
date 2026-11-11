<script setup lang="ts">
// Multi-line text field, same look as UiInput. Attributes are passed through
const model = defineModel<string>({ required: true });
</script>

<template>
	<textarea v-model="model" class="field" />
</template>
