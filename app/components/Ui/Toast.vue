<script setup lang="ts">
// Short note after an action ("You're in!"): an ink card with a check that
// rises in and hides itself after a few seconds. The page places it with
// classes on the root (fixed, e.g. above the action bar).
// The root stays rendered as a live region, so screen readers announce it
const props = withDefaults(
	defineProps<{ title: string; text?: string; duration?: number }>(),
	{ duration: 4000 },
);
const open = defineModel<boolean>("open", { default: false });

// Restarts on every open, cleared when the page is left
let timer: ReturnType<typeof setTimeout> | undefined;
watch(open, (value) => {
	clearTimeout(timer);
	if (value) timer = setTimeout(() => (open.value = false), props.duration);
});
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
	<div
		role="status"
		class="pointer-events-none fixed inset-x-0 z-20 px-4 lg:left-(--side-width)"
	>
		<!-- Desktop: in the page's column, right of the nav rail -->
		<div class="page-column">
			<Transition
				enter-active-class="transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none"
				leave-active-class="transition-[opacity,translate] duration-200 ease-in motion-reduce:transition-none"
				enter-from-class="translate-y-2 opacity-0"
				leave-to-class="translate-y-2 opacity-0"
			>
				<div
					v-if="open"
					class="flex items-center gap-3 rounded-card bg-ink p-3 pr-4 text-cream"
				>
					<span
						class="grid size-10 shrink-0 place-items-center rounded-pill bg-cream text-ink"
					>
						<Icon name="nav:check" class="size-5" aria-hidden="true" />
					</span>
					<span>
						<span class="block text-base font-bold">{{ title }}</span>
						<span v-if="text" class="block text-sm">{{ text }}</span>
					</span>
				</div>
			</Transition>
		</div>
	</div>
</template>
