<script setup lang="ts">
// Cream card with the category icon on a colored blob, a bold title and the
// number of upcoming activities. Categories are navigation, not content.
// Tilt and offset come from the page (class on the component)
const props = defineProps<{
	name: string;
	slug: string;
	icon: string;
	upcoming: number;
}>();

// Blob shape (app/assets/icons/dots/) and color per category slug.
// Full class names, so Tailwind finds them
const blobs: Record<string, { shape: string; color: string }> = {
	"sports-and-fitness": { shape: "mint", color: "text-mint" },
	"nightlife-and-parties": { shape: "sky-blue", color: "text-lavender" },
	creative: { shape: "pink-1", color: "text-lilac" },
	"food-and-drink": { shape: "coral", color: "text-coral" },
	"games-and-fun": { shape: "pink-2", color: "text-pink" },
	relaxation: { shape: "lavender", color: "text-sky-blue" },
	outdoor: { shape: "vanilla-1", color: "text-sage" },
	"live-events": { shape: "peach-2", color: "text-vanilla" },
	culture: { shape: "peach-3", color: "text-peach" },
	"classes-and-workshops": { shape: "vanilla-3", color: "text-coral" },
};
const blob = computed(
	() => blobs[props.slug] ?? { shape: "peach-1", color: "text-peach" },
);
</script>

<template>
	<NuxtLink
		:to="`/categories/${slug}`"
		class="block space-y-2 rounded-card bg-cream p-4 text-brown hover-lift"
	>
		<div class="relative aspect-square">
			<Icon
				:name="`dot:${blob.shape}`"
				class="absolute inset-0 size-full"
				:class="blob.color"
			/>
			<Icon :name="`category:${icon}`" class="relative size-full p-3" />
		</div>
		<h2 class="font-display text-xl leading-tight font-bold wrap-break-word">
			{{ name }}
		</h2>
		<p class="text-sm font-semibold text-gray-500">
			{{ upcoming }} {{ upcoming === 1 ? "event" : "events" }}
		</p>
	</NuxtLink>
</template>
