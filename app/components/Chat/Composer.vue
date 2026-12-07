<script setup lang="ts">
// Message field of a chat, fixed at the bottom of the page (focus layout, no
// bottom nav), above the phone's home indicator. Grows with the text, Enter
// sends, Shift+Enter adds a line. send: saves the message, throws on errors
// (shown above the field, the text stays). A spacer as tall as the
// composer keeps the newest message above it, also while it grows. Placed
// with ChatMessages in one block, last in the page (no space-y gap above it)
const props = defineProps<{ send: (body: string) => Promise<void> }>();

const draft = ref("");
const { run, pending: sending, error: sendError } = useAction();
const field = useTemplateRef("field");
// h-24 until measured (one line)
const bar = useTemplateRef("bar");
const barHeight = useElementHeight(bar);
// Grows (a new line, an alert) while the newest message is in view: the
// page follows, so the message stays above the composer
watch(barHeight, (next, before) => {
	if (!next || !before || next <= before) return;
	const { scrollHeight } = document.documentElement;
	const fromBottom = scrollHeight - window.scrollY - window.innerHeight;
	if (fromBottom <= next - before + 1) window.scrollBy(0, next - before);
});

// Grows with the text up to max-h-40, then scrolls
const fitField = () => {
	const el = field.value;
	if (!el) return;
	el.style.height = "auto";
	el.style.height = `${el.scrollHeight}px`;
};
watch(draft, () => nextTick(fitField));

// Enter sends, except while an input method (Japanese, Chinese, …) is
// composing: there Enter picks the characters. 229: such a key press in
// browsers that report isComposing too late
// Docs: https://developer.mozilla.org/en-US/docs/Web/API/Element/keydown_event
const onEnter = (event: KeyboardEvent) => {
	if (event.isComposing || event.keyCode === 229) return;
	event.preventDefault();
	onSend();
};

const onSend = async () => {
	const body = draft.value.trim();
	if (!body || sending.value) return;
	await run(async () => {
		await props.send(body);
		draft.value = "";
	});
	field.value?.focus();
};
</script>

<template>
	<div
		class="h-24"
		:style="barHeight ? { height: `${barHeight}px` } : undefined"
	>
		<form
			ref="bar"
			class="fixed inset-x-0 bottom-0 z-10 bg-cream px-4 pt-3 pb-[max(--spacing(3),env(safe-area-inset-bottom))] lg:left-(--side-width)"
			@submit.prevent="onSend"
		>
			<!-- Desktop: in the page's column, right of the nav rail -->
			<div class="page-column space-y-2">
				<UiAlert v-if="sendError" type="error">{{ sendError }}</UiAlert>
				<div class="flex items-end gap-2">
					<label for="chat-message" class="sr-only">{{
						$t("chat.message")
					}}</label>
					<textarea
						id="chat-message"
						ref="field"
						v-model="draft"
						rows="1"
						:maxlength="CHAT_MESSAGE_MAX"
						:placeholder="$t('chat.writeMessage')"
						enterkeyhint="send"
						class="field max-h-40 min-h-12 flex-1 resize-none px-5"
						@keydown.enter.exact="onEnter"
					/>
					<button
						type="submit"
						:aria-label="$t('chat.send')"
						:disabled="!draft.trim() || sending"
						class="inline-flex size-12 shrink-0 hover-grow cursor-pointer items-center justify-center rounded-pill bg-ink text-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-default disabled:bg-sand disabled:text-muted"
					>
						<Icon name="nav:send" class="size-5" />
					</button>
				</div>
			</div>
		</form>
	</div>
</template>
