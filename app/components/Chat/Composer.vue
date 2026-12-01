<script setup lang="ts">
// Message field of a chat, fixed at the bottom of the page (focus layout, no
// bottom nav), above the phone's home indicator. Grows with the text, Enter
// sends, Shift+Enter adds a line. send: saves the message, throws on errors
// (shown above the field, the text stays)
const props = defineProps<{ send: (body: string) => Promise<void> }>();

const draft = ref("");
const sending = ref(false);
const sendError = ref("");
const field = useTemplateRef("field");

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
	sending.value = true;
	sendError.value = "";
	try {
		await props.send(body);
		draft.value = "";
	} catch (err) {
		sendError.value = apiErrorMessage(err);
	} finally {
		sending.value = false;
		field.value?.focus();
	}
};
</script>

<template>
	<form
		class="fixed inset-x-0 bottom-0 z-10 space-y-2 bg-cream px-4 pt-3 pb-[max(--spacing(3),env(safe-area-inset-bottom))]"
		@submit.prevent="onSend"
	>
		<UiAlert v-if="sendError" type="error">{{ sendError }}</UiAlert>
		<div class="flex items-end gap-2">
			<label for="chat-message" class="sr-only">Message</label>
			<textarea
				id="chat-message"
				ref="field"
				v-model="draft"
				rows="1"
				:maxlength="CHAT_MESSAGE_MAX"
				placeholder="Write a message"
				enterkeyhint="send"
				class="field max-h-40 min-h-12 flex-1 resize-none rounded-[1.5rem]! px-5"
				@keydown.enter.exact="onEnter"
			/>
			<button
				type="submit"
				aria-label="Send"
				:disabled="!draft.trim() || sending"
				class="inline-flex size-12 shrink-0 hover-grow cursor-pointer items-center justify-center rounded-pill bg-ink text-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-default disabled:bg-sand disabled:text-muted"
			>
				<Icon name="nav:send" class="size-5" />
			</button>
		</div>
	</form>
</template>
