<script setup lang="ts">
// The chat of an activity, only for people going. Messages oldest first,
// grouped by day and by sender; own ones on the right (ink), the others on
// the left (white, with avatar and name). New ones come in live (useChat).
// No bottom nav (focus layout): the composer sits at the bottom instead
definePageMeta({ middleware: "auth", layout: "focus" });

const route = useRoute();

// [slug] matches a single route segment, so it is always a string
const slug = () => route.params.slug as string;

const { chat, error, send } = await useChat(slug);

throwIfNotFound(error, "Chat not found");

useHead({
	title: () => chat.value?.activity.name ?? "Chat",
});

// Taken on the server and reused in the browser, so the times match
const now = useState("chat-now", () => new Date().toISOString());

// Messages of one sender within this time count as one group: name and avatar
// only on the first, the time only below the last
const GROUP_GAP = 5 * 60 * 1000;

const rows = computed(() => {
	const data = chat.value;
	if (!data) return [];
	return data.messages.map((message, i, all) => {
		const previous = all[i - 1];
		const next = all[i + 1];
		const day = zurichDateKey(message.createdAt);
		const together = (a?: ChatMessage, b?: ChatMessage) =>
			!!a &&
			!!b &&
			a.username === b.username &&
			zurichDateKey(a.createdAt) === zurichDateKey(b.createdAt) &&
			Date.parse(b.createdAt) - Date.parse(a.createdAt) < GROUP_GAP;
		return {
			message,
			mine: message.username === data.me,
			// Heading above the first message of each day
			day:
				!previous || zurichDateKey(previous.createdAt) !== day
					? formatDayHeading(message.createdAt, now.value)
					: null,
			first: !together(previous, message),
			last: !together(message, next),
		};
	});
});

// Scrolls the page to the newest message: when the chat opens, and when one
// comes in while you are at the bottom anyway (or you sent it)
const scrollToEnd = () =>
	nextTick(() => window.scrollTo({ top: document.body.scrollHeight }));
const atBottom = () =>
	window.innerHeight + window.scrollY >= document.body.scrollHeight - 160;

let wasAtBottom = true;
watch(
	() => chat.value?.messages.length,
	(count, before) => {
		if (count === undefined) return;
		if (!before || wasAtBottom) scrollToEnd();
	},
	{ flush: "pre" },
);
onMounted(() => {
	if (chat.value) scrollToEnd();
	const onScroll = () => (wasAtBottom = atBottom());
	window.addEventListener("scroll", onScroll, { passive: true });
	onBeforeUnmount(() => window.removeEventListener("scroll", onScroll));
});

// Composer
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

const onSend = async () => {
	const body = draft.value.trim();
	if (!body || sending.value) return;
	sending.value = true;
	sendError.value = "";
	try {
		await send(body);
		draft.value = "";
		wasAtBottom = true;
		scrollToEnd();
	} catch (err) {
		sendError.value = apiErrorMessage(err);
	} finally {
		sending.value = false;
		field.value?.focus();
	}
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader back="/community" :title="chat?.activity.name" :profile="false">
			<NuxtLink
				v-if="chat"
				:to="`/activities/${chat.activity.slug}`"
				aria-label="Show activity"
				class="group inline-flex size-11 items-center justify-center rounded-full border border-line bg-white text-ink focus-visible:outline-2 focus-visible:outline-ink"
			>
				<ActivityCover
					:photo="chat.activity.photo"
					:icon="chat.activity.icon"
					class="size-9 rounded-full transition-transform duration-300 ease-out group-hover:scale-110 motion-reduce:transition-none"
				/>
			</NuxtLink>
		</NavHeader>

		<!-- 403 (not going) and other errors; 404 shows the error page -->
		<template v-if="error">
			<UiAlert type="error">{{ apiErrorMessage(error) }}</UiAlert>
			<UiButton :to="`/activities/${slug()}`">Show activity</UiButton>
		</template>

		<template v-else-if="chat">
			<p class="text-center text-sm text-muted">
				Only people going see this chat. It is deleted on
				{{ formatActivityTime(chat.activity.expiresAt, null) }}.
			</p>

			<p
				v-if="chat.messages.length === 0"
				class="py-8 text-center text-base text-muted"
			>
				No messages yet. Say hi!
			</p>

			<!-- Room at the bottom, so the composer never covers the last message -->
			<ol v-else class="pb-28">
				<li v-for="row in rows" :key="row.message.id">
					<h2
						v-if="row.day"
						class="pt-4 pb-2 text-center text-sm font-bold text-muted"
					>
						{{ row.day }}
					</h2>

					<div
						class="flex items-end gap-2"
						:class="[row.mine && 'justify-end', row.first ? 'mt-3' : 'mt-1']"
					>
						<!-- Avatar on the last message of a group (others only);
						     the same space stays empty on the others -->
						<template v-if="!row.mine">
							<UiAvatar
								v-if="row.last"
								:name="row.message.username"
								:photo="row.message.photo"
								class="mb-6 size-8 text-sm"
							/>
							<span v-else class="size-8 shrink-0" />
						</template>

						<div
							class="flex max-w-[80%] flex-col"
							:class="row.mine ? 'items-end' : 'items-start'"
						>
							<NuxtLink
								v-if="!row.mine && row.first"
								:to="`/users/${row.message.username}`"
								class="mb-1 px-4 text-sm font-bold text-muted hover:underline"
							>
								{{ row.message.username }}
							</NuxtLink>
							<p
								class="rounded-card px-4 py-2 text-base break-words whitespace-pre-line"
								:class="
									row.mine
										? 'bg-ink text-cream'
										: 'border border-line bg-white text-ink'
								"
							>
								{{ row.message.body }}
							</p>
							<time
								v-if="row.last"
								:datetime="row.message.createdAt"
								class="mt-1 px-4 text-sm text-muted"
							>
								{{ formatChatTime(row.message.createdAt, now) }}
							</time>
						</div>
					</div>
				</li>
			</ol>

			<!-- Composer: fixed at the bottom (no nav on this page), above the
			     phone's home indicator -->
			<form
				class="fixed inset-x-0 bottom-0 z-10 space-y-2 border-t border-line bg-cream px-4 pt-3 pb-[max(--spacing(3),env(safe-area-inset-bottom))]"
				@submit.prevent="onSend"
			>
				<UiAlert v-if="sendError" type="error">{{ sendError }}</UiAlert>
				<div class="flex items-end gap-2">
					<label for="chat-message" class="sr-only">Message</label>
					<!-- Enter sends, Shift+Enter adds a line -->
					<textarea
						id="chat-message"
						ref="field"
						v-model="draft"
						rows="1"
						:maxlength="CHAT_MESSAGE_MAX"
						placeholder="Message"
						enterkeyhint="send"
						class="field max-h-40 min-h-12 flex-1 resize-none"
						@keydown.enter.exact.prevent="onSend"
					/>
					<button
						type="submit"
						aria-label="Send"
						:disabled="!draft.trim() || sending"
						class="inline-flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-green-700 text-white hover-grow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-default disabled:bg-sand disabled:text-muted"
					>
						<Icon name="lucide:send-horizontal" class="size-6" />
					</button>
				</div>
			</form>
		</template>
		<UiSkeleton v-else />
	</div>
</template>
