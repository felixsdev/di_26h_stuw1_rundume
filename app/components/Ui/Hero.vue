<script setup lang="ts">
// Photo hero at the top of a profile or an activity: the photo (or a gray
// placeholder without one), edge to edge, rounded at the bottom, big title at
// its bottom. With a photo, an ink gradient rises from the bottom and the
// text turns cream so it stays readable.
// The page pulls it up to the top of the screen with a negative margin.
// Slots: above (over the title), suffix (inside the
// title, e.g. the age), default (under the title, e.g. the location). Each
// gets `dark` (true over a photo) to pick light text
defineProps<{ title: string; photo?: string | null }>();
</script>

<template>
	<section
		class="relative -mx-4 flex min-h-80 flex-col justify-end gap-4 overflow-hidden rounded-b-card bg-gray px-4 pt-20 pb-6"
	>
		<template v-if="photo">
			<!-- The first thing on the page, so it loads right away -->
			<img
				:src="photo"
				alt=""
				fetchpriority="high"
				class="absolute inset-0 size-full object-cover"
			/>
			<div
				class="absolute inset-0 bg-linear-to-t from-ink/80 via-ink/20 to-transparent"
				aria-hidden="true"
			/>
		</template>
		<div class="relative space-y-4">
			<slot name="above" :dark="!!photo" />
			<div class="space-y-1">
				<h1
					class="font-display text-title font-bold wrap-break-word"
					:class="photo ? 'text-cream' : 'text-ink'"
				>
					{{ title }}
					<slot name="suffix" :dark="!!photo" />
				</h1>
				<slot :dark="!!photo" />
			</div>
		</div>
	</section>
</template>
