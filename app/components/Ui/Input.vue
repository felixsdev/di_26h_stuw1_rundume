<script setup lang="ts">
// Shared text field style. Attributes (type, placeholder, required,
// maxlength, autocomplete, …) are passed through to the <input>
const model = defineModel<string>({ required: true });
</script>

<template>
	<input v-model="model" class="field" />
</template>
