<script setup lang="ts">
// Stacks UiInput / UiTextarea fields in one paper card, a thin line between
// them. The fields see the group (provide) and drop their own card.
// Usage: <UiFieldGroup><UiInput … /><UiTextarea … /></UiFieldGroup>
provide(FIELD_GROUP, true);
</script>

<template>
	<div class="divide-y divide-line rounded-card bg-paper px-4">
		<slot />
	</div>
</template>
