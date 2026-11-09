<script setup lang="ts">
// Text field from the styleguide. Attributes (type, placeholder, required,
// maxlength, autocomplete, …) are passed through to the <input>
const model = defineModel<string>({ required: true });
</script>

<template>
	<input
		v-model="model"
		class="block w-full border border-gray-200 border-b-gray-950 bg-gray-100 p-4 text-base text-gray-950 placeholder:text-gray-500 transition-colors duration-300 focus:border-gray-950 focus:bg-gray-50 focus:outline-gray-950"
	/>
</template>
