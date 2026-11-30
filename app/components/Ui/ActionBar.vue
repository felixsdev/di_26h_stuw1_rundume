<script setup lang="ts">
// The one main action of a screen, at the end of the page. Place it inside
// the <form>, so a submit button in it still submits. Its slot is usually an
// error alert and a UiButton (several side by side in a flex row).
// fixed: stays on screen on a paper bar right above the bottom nav (activity
// pages, profiles), together they read as one panel (it covers the nav's
// shadow, z-20). Its own shadow is clipped to the top edge, so it does not
// darken the nav below and both show the same paper.
// A spacer keeps the end of the page from hiding behind it.
// sticky: for pages without the bottom nav (onboarding, focus layout). In
// the page flow at the bottom (mt-auto), but stays at the screen's bottom
// edge while a long step scrolls, on the page color (cream) with the bottom
// nav's shadow (clipped to the top edge, only with more to scroll), full width (-mx-4). -mb-6 takes
// the layout's py-6, so it ends at the same spot
// Both: the shadow only shows while page content is hidden below (more to
// scroll), not on a page that fits or once scrolled to the end
defineProps<{ fixed?: boolean; sticky?: boolean }>();
// Classes go to the bar itself, not the spacer
defineOptions({ inheritAttrs: false });

// false on the server, so the first paint has none. ResizeObserver: the page
// grows or shrinks without a scroll (a step changes, an alert shows)
const moreBelow = ref(false);
const update = () => {
	const { scrollHeight } = document.documentElement;
	moreBelow.value = scrollHeight - window.scrollY - window.innerHeight > 1;
};
let observer: ResizeObserver | undefined;
onMounted(() => {
	update();
	window.addEventListener("scroll", update, { passive: true });
	window.addEventListener("resize", update, { passive: true });
	observer = new ResizeObserver(update);
	observer.observe(document.body);
});
onBeforeUnmount(() => {
	window.removeEventListener("scroll", update);
	window.removeEventListener("resize", update);
	observer?.disconnect();
});
</script>

<template>
	<div v-if="fixed" class="h-18">
		<div
			class="fixed inset-x-0 bottom-(--nav-height) z-20 space-y-2 bg-paper px-4 pt-3 pb-3 transition-shadow duration-300 [clip-path:inset(-1rem_0_0_0)] motion-reduce:transition-none"
			:class="moreBelow && 'shadow-bar'"
			v-bind="$attrs"
		>
			<slot />
		</div>
	</div>
	<div
		v-else
		class="space-y-2 pt-4"
		:class="[
			sticky &&
				'sticky bottom-0 z-10 -mx-4 -mb-6 bg-cream px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] transition-shadow duration-300 [clip-path:inset(-1rem_0_0_0)] motion-reduce:transition-none',
			sticky && moreBelow && 'shadow-bar',
		]"
		v-bind="$attrs"
	>
		<slot />
	</div>
</template>
