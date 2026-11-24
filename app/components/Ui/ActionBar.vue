<script setup lang="ts">
// The one main action of a screen, at the end of the page (scrolls with it,
// never fixed above the bottom nav). Place it inside the <form>, so a submit
// button in it still submits. Its slot is usually an error alert and a UiButton
</script>

<template>
	<div class="space-y-2 pt-4">
		<slot />
	</div>
</template>
