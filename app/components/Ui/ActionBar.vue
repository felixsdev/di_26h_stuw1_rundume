<script setup lang="ts">
// The one main action of a screen, fixed at the bottom in the thumb zone
// (above the bottom nav). Place it inside the <form>, so a submit button in it
// still submits. Its slot is usually an error alert and a UiButton
</script>

<template>
	<!-- Keeps the end of the page free above the fixed bar -->
	<div class="h-16" aria-hidden="true" />
	<div class="fixed inset-x-0 bottom-(--nav-height) z-10 space-y-2 px-4 pb-2">
		<slot />
	</div>
</template>
