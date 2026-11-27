<script setup lang="ts">
// Stacks UiInput / UiTextarea fields in one paper card, a thin line between
// them. The fields see the group (provide) and drop their own card; the
// focus ring goes around the whole card, the focused field's label turns ink.
// Usage: <UiFieldGroup><UiInput … /><UiTextarea … /></UiFieldGroup>
provide(FIELD_GROUP, true);
</script>

<template>
	<div
		class="divide-y divide-line rounded-card bg-paper px-4 focus-within:outline-2 focus-within:outline-ink"
	>
		<slot />
	</div>
</template>
