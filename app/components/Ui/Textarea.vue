<script setup lang="ts">
// Multi-line text field, same look as UiInput. Attributes are passed through
const model = defineModel<string>({ required: true });
</script>

<template>
	<textarea
		v-model="model"
		class="block w-full border border-gray-200 border-b-gray-950 bg-gray-100 p-4 text-base text-gray-950 transition-colors duration-300 placeholder:text-gray-500 focus:border-gray-950 focus:bg-gray-50 focus:outline-gray-950"
	/>
</template>
