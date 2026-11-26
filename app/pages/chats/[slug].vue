<script setup lang="ts">
// The chat of an activity, only for people going. Header: the activity's
// cover, name, who's going and when (taps lead to the activity), … for more.
// Below it the meeting point (its town) with a route link, then the messages oldest
// first, grouped by day and by sender; own ones on the right (ink), the others
// on the left (white, with avatar and name), a note where you joined. New ones
// come in live (useChat).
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

type Row =
	| {
			kind: "message";
			message: ChatMessage;
			mine: boolean;
			first: boolean;
			last: boolean;
	  }
	| { kind: "joined"; at: string };

// Messages and the "You joined" note, in time order, each with the day
// heading above the first of its day
const rows = computed(() => {
	const data = chat.value;
	if (!data) return [];
	const together = (a?: ChatMessage, b?: ChatMessage) =>
		!!a &&
		!!b &&
		a.username === b.username &&
		zurichDateKey(a.createdAt) === zurichDateKey(b.createdAt) &&
		Date.parse(b.createdAt) - Date.parse(a.createdAt) < GROUP_GAP;

	// The note goes before the first message sent after joining, or at the
	// end. Not when all loaded messages are newer and some weren't loaded
	const joined = Date.parse(data.joinedAt);
	const at = data.messages.findIndex(
		(message) => Date.parse(message.createdAt) >= joined,
	);
	const noteAt =
		at === -1
			? data.messages.length
			: at > 0 || data.messages.length < CHAT_MESSAGES_LIMIT
				? at
				: null;

	const list: Row[] = [];
	data.messages.forEach((message, i, all) => {
		if (i === noteAt) list.push({ kind: "joined", at: data.joinedAt });
		// The note breaks a group
		const previous = i === noteAt ? undefined : all[i - 1];
		const next = i + 1 === noteAt ? undefined : all[i + 1];
		list.push({
			kind: "message",
			message,
			mine: message.username === data.me,
			first: !together(previous, message),
			last: !together(message, next),
		});
	});
	if (noteAt === data.messages.length)
		list.push({ kind: "joined", at: data.joinedAt });

	return list.map((row, i) => {
		const at = row.kind === "message" ? row.message.createdAt : row.at;
		const before = list[i - 1];
		const beforeAt = before
			? before.kind === "message"
				? before.message.createdAt
				: before.at
			: null;
		return {
			...row,
			key: row.kind === "message" ? row.message.id : "joined",
			day:
				!beforeAt || zurichDateKey(beforeAt) !== zurichDateKey(at)
					? formatDayHeading(at, now.value)
					: null,
		};
	});
});

// The town of the meeting point (Mapbox, only in the browser). Not found or
// failed: the bar just says "Pinned on the map"
const { nameOf } = usePlaceSearch();
const { data: town } = useAsyncData(
	() => `chat-town-${slug()}`,
	async () => {
		const point = chat.value?.activity.point;
		return point ? await nameOf(point).catch(() => null) : null;
	},
	{ server: false, lazy: true, watch: [() => chat.value?.activity.point] },
);

// Google Maps directions to the pin (like the activity page)
// Docs: https://developers.google.com/maps/documentation/urls/get-started
const routeUrl = computed(() => {
	const point = chat.value?.activity.point;
	return point
		? `https://www.google.com/maps/dir/?api=1&destination=${point.lat}%2C${point.lng}`
		: null;
});

const menuOpen = ref(false);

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
		<NavHeader back="/chats" :profile="false">
			<template #title>
				<NuxtLink
					v-if="chat"
					:to="`/activities/${chat.activity.slug}`"
					class="group flex min-w-0 items-center gap-2 rounded-small focus-visible:outline-2 focus-visible:outline-ink"
				>
					<ActivityCover
						:photo="chat.activity.photo"
						:icon="chat.activity.icon"
						class="size-11 rounded-small transition-transform duration-300 ease-out group-hover:scale-105 motion-reduce:transition-none"
					/>
					<span class="min-w-0">
						<h1 class="truncate text-base font-bold text-ink">
							{{ chat.activity.name }}
						</h1>
						<span class="block truncate text-sm text-muted">
							{{ chat.activity.participantCount }} going ·
							{{ formatDayKey(zurichDateKey(chat.activity.startsAt)) }},
							{{ isoToZurichLocal(chat.activity.startsAt).slice(11) }}
						</span>
					</span>
				</NuxtLink>
			</template>
			<button
				v-if="chat"
				type="button"
				aria-label="More"
				class="group inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-line bg-white text-ink focus-visible:outline-2 focus-visible:outline-ink"
				@click="menuOpen = true"
			>
				<Icon
					name="lucide:ellipsis"
					class="size-6 transition-transform duration-300 ease-out group-hover:scale-110 motion-reduce:transition-none"
					aria-hidden="true"
				/>
			</button>
		</NavHeader>

		<!-- 403 (not going) and other errors; 404 shows the error page -->
		<template v-if="error">
			<UiAlert type="error">{{ apiErrorMessage(error) }}</UiAlert>
			<UiButton :to="`/activities/${slug()}`">Show activity</UiButton>
		</template>

		<template v-else-if="chat">
			<!-- Where to meet, with directions. When is in the header. Sticks
			     right under the fixed header (pt-6 + h-11 + pb-3 = 80 px, top-20):
			     mt-3 starts it there, so it doesn't move; the cream edge hides
			     the messages scrolling under it -->
			<div
				v-if="routeUrl"
				class="sticky top-20 z-5 -mx-4 mt-3 bg-cream px-4 pt-1 pb-3"
			>
				<div class="flex items-center gap-4 rounded-small bg-sand px-4 py-3">
					<Icon
						name="lucide:map-pin"
						class="size-5 shrink-0 text-ink"
						aria-hidden="true"
					/>
					<div class="min-w-0 flex-1">
						<p class="truncate text-base font-bold text-ink">Meeting point</p>
						<p class="truncate text-sm text-muted">
							{{ town ? `Near ${town}` : "Pinned on the map" }}
						</p>
					</div>
					<a
						:href="routeUrl"
						target="_blank"
						rel="noopener noreferrer"
						class="grid h-11 shrink-0 hover-grow place-items-center rounded-full border border-line bg-white px-4 text-sm font-bold text-ink"
					>
						Route
					</a>
				</div>
			</div>

			<!-- Room at the bottom, so the composer never covers the last message -->
			<div class="pb-28">
				<ol>
					<li v-for="row in rows" :key="row.key">
						<h2 v-if="row.day" class="flex justify-center pt-4 pb-2">
							<span class="rounded-full bg-sand px-3 py-1 text-sm text-muted">
								{{ row.day }}
							</span>
						</h2>

						<p v-if="row.kind === 'joined'" class="flex justify-center py-2">
							<span class="rounded-full bg-sand px-3 py-1 text-sm text-muted">
								{{
									chat.isOwner
										? "You created the event"
										: "You joined the event"
								}}
								· {{ formatChatTime(row.at, now) }}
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
									:to="`/users/${row.message.username}`"
									:aria-label="`Profile of ${row.message.username}`"
									class="mb-6 shrink-0 hover-grow rounded-full focus-visible:outline-2 focus-visible:outline-ink"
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
								<NuxtLink
									v-if="!row.mine && row.first"
									:to="`/users/${row.message.username}`"
									class="mb-1 px-4 text-sm font-bold text-ink hover:underline"
								>
									{{ row.message.username }}
								</NuxtLink>
								<!-- The bottom corner toward the sender is nearly square -->
								<p
									class="rounded-card px-4 py-2 text-base break-words whitespace-pre-line"
									:class="
										row.mine
											? 'rounded-br-[0.25rem] bg-ink text-cream'
											: 'rounded-bl-[0.25rem] border border-line bg-white text-ink'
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
				<p
					v-if="chat.messages.length === 0"
					class="py-8 text-center text-base text-muted"
				>
					No messages yet. Say hi!
				</p>
			</div>

			<UiDialog v-model:open="menuOpen" title="Chat">
				<p class="text-base text-muted">
					Only people going see this chat. It is deleted on
					{{ formatActivityTime(chat.activity.expiresAt, null) }}.
				</p>
				<UiLinkRow :to="`/activities/${chat.activity.slug}`">
					Show activity
				</UiLinkRow>
			</UiDialog>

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
						placeholder="Write a message"
						enterkeyhint="send"
						class="field max-h-40 min-h-12 flex-1 resize-none rounded-[1.5rem]! px-5"
						@keydown.enter.exact.prevent="onSend"
					/>
					<button
						type="submit"
						aria-label="Send"
						:disabled="!draft.trim() || sending"
						class="inline-flex size-12 shrink-0 hover-grow cursor-pointer items-center justify-center rounded-full bg-ink text-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-default disabled:bg-sand disabled:text-muted"
					>
						<Icon name="lucide:send" class="size-5" />
					</button>
				</div>
			</form>
		</template>
		<UiSkeleton v-else />
	</div>
</template>
