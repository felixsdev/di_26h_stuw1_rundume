<script setup lang="ts">
// Gray shapes that stand in for a page's content while its data loads (the
// fetch composables are lazy, so a page opens before its data is there).
// Same outline as what comes: list (activity cards), hero (profile or
// activity: photo hero, then text) or grid (category cards).
// The page passes its own margins via class (e.g. -mt-17 for the hero)
withDefaults(defineProps<{ variant?: "list" | "hero" | "grid" }>(), {
	variant: "list",
});
</script>

<template>
	<div
		role="status"
		class="animate-pulse motion-reduce:animate-none"
		:aria-label="$t('common.loading')"
	>
		<ul v-if="variant === 'list'" class="space-y-2">
			<li v-for="n in 3" :key="n" class="h-32 rounded-card bg-paper" />
		</ul>

		<template v-else-if="variant === 'hero'">
			<div class="-mx-4 h-80 rounded-b-edge bg-gray" />
			<div class="mt-4 space-y-2">
				<!-- The title under the photo -->
				<div class="h-8 w-3/4 rounded-pill bg-sand" />
				<div class="h-4 rounded-pill bg-sand" />
				<div class="h-4 w-2/3 rounded-pill bg-sand" />
			</div>
		</template>

		<!-- Like the category grid: right column lower -->
		<ul v-else class="grid grid-cols-2 gap-4 pb-8 lg:grid-cols-3">
			<li
				v-for="n in 6"
				:key="n"
				class="h-40 rounded-card bg-paper even:translate-y-8 lg:even:translate-y-0 lg:[&:nth-child(3n+2)]:translate-y-8"
			/>
		</ul>
	</div>
</template>
