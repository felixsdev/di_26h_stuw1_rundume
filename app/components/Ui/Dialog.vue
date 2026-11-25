<script setup lang="ts">
// Popup card in the middle of the screen over a dimmed page (native <dialog>
// opened with showModal, so focus stays inside and the page behind is inert).
// Closes with the × button, Escape or a tap outside the card.
//
//   <UiDialog v-model:open="open" title="Who's going">…</UiDialog>
//
// Docs: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog
defineProps<{ title: string }>();
const open = defineModel<boolean>("open", { default: false });

const dialog = useTemplateRef("dialog");
const titleId = useId();

// The model drives the element: showModal() only runs in the browser
watch(
	open,
	(value) => {
		if (!dialog.value) return;
		if (value && !dialog.value.open) dialog.value.showModal();
		if (!value && dialog.value.open) dialog.value.close();
	},
	{ flush: "post" },
);

// A tap outside the card lands on the <dialog> itself (it has no padding,
// the card fills it). closedby="any" does this too, but not in Safari yet
const onClick = (event: MouseEvent) => {
	if (event.target === dialog.value) open.value = false;
};
</script>

<template>
	<!-- @close: Escape and close() both end here, so the model follows -->
	<dialog
		ref="dialog"
		class="m-auto w-[calc(100%-2rem)] max-w-md bg-transparent p-0 text-ink backdrop:bg-ink/40"
		:aria-labelledby="titleId"
		@close="open = false"
		@click="onClick"
	>
		<div class="max-h-[80dvh] space-y-4 overflow-y-auto rounded-card bg-cream p-4">
			<div class="flex items-center justify-between gap-4">
				<h2 :id="titleId" class="font-display text-section font-bold text-ink">
					{{ title }}
				</h2>
				<button
					type="button"
					class="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-white text-ink hover-grow focus-visible:outline-2 focus-visible:outline-ink"
					aria-label="Close"
					autofocus
					@click="open = false"
				>
					<Icon name="lucide:x" class="size-5" aria-hidden="true" />
				</button>
			</div>
			<slot />
		</div>
	</dialog>
</template>
