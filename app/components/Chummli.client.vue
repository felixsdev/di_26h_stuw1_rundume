<script setup lang="ts">
// Chummli, the mascot (welcome screen, 404 page): spins through all his
// poses on a loop (canvas, app/lib/chummli.mjs, images in public/chummli/). Browser
// only (.client): the library draws on a canvas. Square, as wide as its
// space. With reduced motion it fades between the poses instead of spinning.
// With `intro` (AppSplash) he only spins once into that pose and stays there,
// then emits introEnd.
// The colors are in the images: body pink (--color-pink, like the landing
// page; also in the favicon and public/icons/), lines ink
import type { Chummli, ChummliPose } from "~/lib/chummli.mjs";

const props = defineProps<{ intro?: ChummliPose }>();
const emit = defineEmits<{ introEnd: [] }>();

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
	chummli = mount(
		el.value,
		props.intro
			? {
					posen: [props.intro],
					auto: false,
					intro: true,
					onIntroEnd: () => emit("introEnd"),
					fit: 0.56,
					basePath,
				}
			: { posen: POSEN, auto: true, fit: 0.56, basePath },
	);
});
onBeforeUnmount(() => {
	unmounted = true;
	chummli?.stop();
});
</script>

<template>
	<div ref="el" class="aspect-square w-full" aria-hidden="true" />
</template>
