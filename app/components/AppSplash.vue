<script setup lang="ts">
// Splash when the app opens (app.vue): a cream cover over everything while
// the page hydrates, Chummli spins once into his cheering pose, holds it a
// moment, then the cover fades out. Rendered on the server, so it's there
// from the first paint. Once per browser session: a script in app.vue's head
// sets html.no-splash on every later load before the page paints (main.css
// hides it). Without JavaScript it fades out on its own (animate-splash-out)
const HOLD_MS = 500; // in the pose before the cover fades
const MAX_MS = 5000; // slow images: don't wait for Chummli any longer

const shown = ref(true);
const playing = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;

function hide(after = 0) {
	clearTimeout(timer);
	timer = setTimeout(() => (shown.value = false), after);
}

onMounted(() => {
	if (document.documentElement.classList.contains("no-splash")) {
		shown.value = false;
		return;
	}
	playing.value = true;
	hide(MAX_MS);
});
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
	<!-- type: end with the fade, not the no-JS fallback animation (6 s) -->
	<Transition
		type="transition"
		leave-active-class="transition-opacity duration-300"
		leave-to-class="opacity-0"
	>
		<div
			v-if="shown"
			class="splash fixed inset-x-(--app-inset) top-(--app-top) bottom-(--app-bottom) z-40 flex animate-splash-out items-center justify-center bg-cream"
			aria-hidden="true"
		>
			<div class="aspect-square w-full max-w-[min(16rem,40dvh)]">
				<Chummli v-if="playing" intro="jubel" @intro-end="hide(HOLD_MS)" />
			</div>
		</div>
	</Transition>
</template>
