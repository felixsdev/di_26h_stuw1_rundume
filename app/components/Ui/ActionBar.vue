<script setup lang="ts">
// The one main action of a screen, at the end of the page. Place it inside
// the <form>, so a submit button in it still submits. Its slot is usually an
// error alert and a UiButton (several side by side in a flex row).
// fixed: stays on screen at the bottom on a paper bar (like the nav), in place of the bottom
// nav (activity pages, focus layout).
// A spacer keeps the end of the page from hiding behind it
defineProps<{ fixed?: boolean }>();
// Classes go to the bar itself, not the spacer
defineOptions({ inheritAttrs: false });
</script>

<template>
	<div v-if="fixed" class="h-18">
		<div
			class="fixed inset-x-0 bottom-0 z-10 space-y-2 bg-paper px-4 pt-3 pb-[max(--spacing(3),env(safe-area-inset-bottom))] shadow-bar"
			v-bind="$attrs"
		>
			<slot />
		</div>
	</div>
	<div v-else class="space-y-2 pt-4" v-bind="$attrs">
		<slot />
	</div>
</template>
