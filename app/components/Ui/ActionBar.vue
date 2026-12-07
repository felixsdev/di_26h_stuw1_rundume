<script setup lang="ts">
// The one main action of a screen, at the end of the page. Place it inside
// the <form>, so a submit button in it still submits. Its slot is usually an
// error alert and a UiButton (several side by side in a flex row).
// fixed: stays on screen on a paper bar at the bottom edge, in place of the
// bottom nav (activity pages, profiles: the page uses the focus layout while
// it shows). Its shadow is clipped to the top edge.
// A spacer as tall as the bar keeps the end of the page from hiding behind
// it, also when the bar grows (an alert, the request message). Put it last,
// outside any space-y stack: the spacer would take the stack's gaps, and the
// page would end with more than the layout's 24 px above the bar.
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

// The fixed bar's height for its spacer (h-18 until measured: one button)
const bar = useTemplateRef("bar");
const barHeight = useElementHeight(bar);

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
	<div
		v-if="fixed"
		class="h-18"
		:style="barHeight ? { height: `${barHeight}px` } : undefined"
	>
		<div
			ref="bar"
			class="fixed inset-x-0 bottom-0 z-20 bg-paper px-4 pt-3 pb-[max(--spacing(3),env(safe-area-inset-bottom))] transition-shadow duration-300 [clip-path:inset(-1rem_0_0_0)] motion-reduce:transition-none lg:left-(--side-width)"
			:class="moreBelow && 'shadow-bar'"
			v-bind="$attrs"
		>
			<!-- Desktop: in the page's column, the bar right of the nav rail -->
			<div class="page-column space-y-2">
				<slot />
			</div>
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
