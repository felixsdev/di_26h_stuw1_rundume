<script setup lang="ts">
// The messages of a chat (activity or direct), oldest first, grouped by day
// and by sender; own ones on the right (ink), the others on the left (paper,
// with avatar and name, only the avatar links to the profile). note: a pill at its
// time between the messages ("You joined the activity"), activity chats only.
// Scrolls the page to the newest message when the chat opens, when one comes
// in while you are at the bottom anyway, and when you sent one.
// The fixed <ChatComposer> after it leaves room for itself (its spacer).
// While scrolling the rows trail a little and spring back (useSpringyScroll).
// now: taken on the server (useState), so the times match
// Dates in the app's language
const { formatDayHeading, formatChatTime } = useDates();
const props = defineProps<{
	messages: ChatMessage[];
	me: string;
	now: string;
	note?: { at: string; text: string } | null;
	// Shown without messages
	empty?: string;
}>();

// Messages of one sender within this time count as one group: name and avatar
// only on the first, the time only below the last
const GROUP_GAP = 5 * 60 * 1000;

type Row =
	| {
			kind: "message";
			message: ChatMessage;
			mine: boolean;
			first: boolean;
			last: boolean;
	  }
	| { kind: "note"; at: string };

// Messages and the note, in time order, each with the day heading above the
// first of its day
const rows = computed(() => {
	const messages = props.messages;
	const together = (a?: ChatMessage, b?: ChatMessage) =>
		!!a &&
		!!b &&
		a.username === b.username &&
		zurichDateKey(a.createdAt) === zurichDateKey(b.createdAt) &&
		Date.parse(b.createdAt) - Date.parse(a.createdAt) < GROUP_GAP;

	// The note goes before the first message sent after it, or at the end.
	// Not when all loaded messages are newer and some weren't loaded
	let noteAt: number | null = null;
	if (props.note) {
		const noteTime = Date.parse(props.note.at);
		const at = messages.findIndex(
			(message) => Date.parse(message.createdAt) >= noteTime,
		);
		noteAt =
			at === -1
				? messages.length
				: at > 0 || messages.length < CHAT_MESSAGES_LIMIT
					? at
					: null;
	}
	const noteRow = (): Row => ({ kind: "note", at: props.note!.at });

	const list: Row[] = [];
	messages.forEach((message, i, all) => {
		if (i === noteAt) list.push(noteRow());
		// The note breaks a group
		const previous = i === noteAt ? undefined : all[i - 1];
		const next = i + 1 === noteAt ? undefined : all[i + 1];
		list.push({
			kind: "message",
			message,
			mine: message.username === props.me,
			first: !together(previous, message),
			last: !together(message, next),
		});
	});
	if (noteAt === messages.length) list.push(noteRow());

	const timeOf = (row: Row) =>
		row.kind === "message" ? row.message.createdAt : row.at;
	return list.map((row, i) => {
		const before = list[i - 1];
		return {
			...row,
			key: row.kind === "message" ? row.message.id : "note",
			day:
				!before || zurichDateKey(timeOf(before)) !== zurichDateKey(timeOf(row))
					? formatDayHeading(timeOf(row), props.now)
					: null,
		};
	});
});

const scrollToEnd = () =>
	nextTick(() => window.scrollTo({ top: document.body.scrollHeight }));
const atBottom = () =>
	window.innerHeight + window.scrollY >= document.body.scrollHeight - 160;

let wasAtBottom = true;
watch(
	() => props.messages.length,
	(count, before) => {
		const newest = props.messages[count - 1];
		if (!before || wasAtBottom || newest?.username === props.me) scrollToEnd();
	},
	{ flush: "pre" },
);
const root = useTemplateRef("root");
useSpringyScroll(() =>
	root.value?.querySelectorAll<HTMLElement>(":scope > ol > li"),
);

onMounted(() => {
	scrollToEnd();
	const onScroll = () => (wasAtBottom = atBottom());
	window.addEventListener("scroll", onScroll, { passive: true });
	onBeforeUnmount(() => window.removeEventListener("scroll", onScroll));
});
</script>

<template>
	<div ref="root">
		<!-- New messages rise in softly (not the ones there when the chat opens) -->
		<TransitionGroup
			tag="ol"
			enter-active-class="transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none"
			enter-from-class="translate-y-2 opacity-0"
		>
			<li v-for="row in rows" :key="row.key">
				<h2 v-if="row.day" class="flex justify-center pt-4 pb-2">
					<span class="rounded-pill bg-sand px-3 py-1 text-sm text-muted">
						{{ row.day }}
					</span>
				</h2>

				<p v-if="row.kind === 'note'" class="flex justify-center py-2">
					<span class="rounded-pill bg-sand px-3 py-1 text-sm text-muted">
						{{ note?.text }} · {{ formatChatTime(row.at, now) }}
					</span>
				</p>

				<div
					v-else
					class="flex items-end gap-2"
					:class="[row.mine && 'justify-end', row.first ? 'mt-3' : 'mt-1']"
				>
					<!-- Avatar on the last message of a group (others only);
					     the same space stays empty on the others -->
					<template v-if="!row.mine">
						<NuxtLink
							v-if="row.last"
							:to="userUrl(row.message.username)"
							:aria-label="
								$t('chat.profileOf', { username: row.message.username })
							"
							class="mb-6 shrink-0 hover-grow rounded-pill focus-visible:outline-2 focus-visible:outline-ink"
						>
							<UiAvatar
								:name="row.message.username"
								:photo="row.message.photo"
								class="size-8 text-sm"
							/>
						</NuxtLink>
						<span v-else class="size-8 shrink-0" />
					</template>

					<div
						class="flex max-w-[80%] flex-col"
						:class="row.mine ? 'items-end' : 'items-start'"
					>
						<span
							v-if="!row.mine && row.first"
							class="mb-1 px-4 text-sm font-bold text-ink"
						>
							{{ row.message.username }}
						</span>
						<!-- The bottom corner toward the sender is nearly square -->
						<p
							class="rounded-card px-4 py-2 text-base break-words whitespace-pre-line"
							:class="
								row.mine
									? 'rounded-br-tail bg-ink text-cream'
									: 'rounded-bl-tail bg-paper text-ink'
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
		</TransitionGroup>
		<p
			v-if="messages.length === 0"
			class="py-8 text-center text-base text-muted"
		>
			{{ empty ?? $t("chat.noMessagesSayHi") }}
		</p>
	</div>
</template>
