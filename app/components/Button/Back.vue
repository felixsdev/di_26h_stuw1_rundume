<script setup lang="ts">
// Back button to a page chosen per usage; styling comes from ButtonApp
defineProps<{ to: string }>();
</script>

<template>
	<ButtonApp :to="to">
		<Icon name="lucide:arrow-left" class="size-4" />
		<span>Back</span>
	</ButtonApp>
</template>
