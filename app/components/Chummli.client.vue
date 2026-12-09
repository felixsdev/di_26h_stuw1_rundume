<script setup lang="ts">
// Chummli, the mascot (welcome screen, 404 page): spins through all his
// poses on a loop (canvas, app/lib/chummli.mjs, images in public/chummli/). Browser
// only (.client): the library draws on a canvas. Square, as wide as its
// space. With reduced motion it fades between the poses instead of spinning.
// The colors are in the images: body brown (#6e5440, --color-brown; a beige
// one vanished on the cream page), lines ink
import type { Chummli } from "~/lib/chummli.mjs";

const el = useTemplateRef<HTMLDivElement>("el");
const basePath = `${useRuntimeConfig().app.baseURL}chummli/`;
let chummli: Chummli | undefined;
let unmounted = false;

onMounted(async () => {
	await nextTick();
	// Loaded here, so the code only ships with this screen
	const { mount, POSEN } = await import("~/lib/chummli.mjs");
	if (unmounted || !el.value) return;
	// fit 0.56: as big as he goes with the tallest pose (bubbles) still
	// inside the square (0.5 is the library's default, with room to spare)
	chummli = mount(el.value, { posen: POSEN, auto: true, fit: 0.56, basePath });
});
onBeforeUnmount(() => {
	unmounted = true;
	chummli?.stop();
});
</script>

<template>
	<div ref="el" class="aspect-square w-full" aria-hidden="true" />
</template>
