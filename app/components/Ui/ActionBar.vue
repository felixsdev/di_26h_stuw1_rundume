<script setup lang="ts">
// The one main action of a screen, at the end of the page. Place it inside
// the <form>, so a submit button in it still submits. Its slot is usually an
// error alert and a UiButton (several side by side in a flex row).
// fixed: stays on screen on a paper bar right above the bottom nav (activity
// pages, profiles), together they read as one panel (it covers the nav's
// shadow, z-20). Its own shadow is clipped to the top edge, so it does not
// darken the nav below and both show the same paper.
// A spacer keeps the end of the page from hiding behind it
defineProps<{ fixed?: boolean }>();
// Classes go to the bar itself, not the spacer
defineOptions({ inheritAttrs: false });
</script>

<template>
	<div v-if="fixed" class="h-18">
		<div
			class="fixed inset-x-0 bottom-(--nav-height) z-20 space-y-2 bg-paper px-4 pt-3 pb-3 shadow-bar [clip-path:inset(-1rem_0_0_0)]"
			v-bind="$attrs"
		>
			<slot />
		</div>
	</div>
	<div v-else class="space-y-2 pt-4" v-bind="$attrs">
		<slot />
	</div>
</template>
