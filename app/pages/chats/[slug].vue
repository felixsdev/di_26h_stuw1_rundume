<script setup lang="ts">
// The chat of an activity, only for people going. Header: the activity's
// cover, name, who's going and when (taps lead to the activity), an info
// button for the chat popup (when the chat is deleted, who can be in it, the
// meeting point with a route link).
// Below it the messages (ChatMessages) with a note where you joined. New
// ones come in live (useChat).
// No bottom nav (focus layout): the composer sits at the bottom instead
// Dates in the app's language
const { formatDayHeading, formatTimeRange, formatActivityWhen } = useDates();
definePageMeta({ middleware: "auth", layout: "focus" });

const route = useRoute();

// [slug] matches a single route segment, so it is always a string
const slug = () => route.params.slug as string;

const { chat, error, send } = await useChat(slug);

throwIfNotFound(error, "Chat not found");

const { t } = useI18n();
useHead({
	title: () => chat.value?.activity.name ?? t("common.chat"),
});

// Taken on the server and reused in the browser, so the times match
const now = useState("chat-now", () => new Date().toISOString());

// When it happens, like on the activity page: "Tomorrow, 18:00-20:00"
const when = computed(() => {
	const activity = chat.value?.activity;
	return activity
		? formatActivityWhen(activity.startsAt, activity.endsAt, now.value)
		: "";
});

// The address of the meeting point, the same lookup as ActivityLocationField
// so it reads like when the activity was created (Mapbox, only in the
// browser). Not found or failed: the row just says "Pinned on the map"
const { nameOf } = usePlaceSearch({ addresses: true });
const { data: place } = useAsyncData(
	() => `chat-place-${slug()}`,
	async () => {
		const point = chat.value?.activity.point;
		return point ? await nameOf(point).catch(() => null) : null;
	},
	{ server: false, lazy: true, watch: [() => chat.value?.activity.point] },
);

// The info button opens the chat popup
const menuOpen = ref(false);

// Popup to pick the maps app for directions to the pin (like the activity
// page). Replaces the chat popup, so only one is open
const routeOpen = ref(false);
const openRoute = () => {
	menuOpen.value = false;
	routeOpen.value = true;
};

// When the chat and its messages are deleted: "Deleted tomorrow at 20:00",
// "Deleted on Fri 5 Dec at 20:00"
const deleted = computed(() => {
	const at = chat.value?.activity.expiresAt;
	if (!at) return "";
	const time = formatTimeRange(at, null);
	const day = zurichDateKey(at);
	const today = zurichDateKey(now.value);
	if (day === today) return t("chat.deletedToday", { time });
	if (day === addDays(today, 1)) return t("chat.deletedTomorrow", { time });
	return t("chat.deletedOn", { day: formatDayHeading(at, now.value), time });
});
</script>

<template>
	<div class="space-y-4">
		<NavHeader back="/chats" :profile="false">
			<template #title>
				<NuxtLink
					v-if="chat"
					:to="`/activities/${chat.activity.slug}`"
					class="flex min-w-0 hover-grow-card items-center gap-2 rounded-small focus-visible:outline-2 focus-visible:outline-ink"
				>
					<ActivityCover
						:photo="chat.activity.photo"
						:icon="chat.activity.icon"
						class="size-11 rounded-pill"
					/>
					<span class="min-w-0">
						<h1 class="truncate text-base font-bold text-ink">
							{{ chat.activity.name }}
						</h1>
						<span class="block truncate text-sm text-muted">
							{{
								$t("chat.going", { n: chat.activity.participantCount, when })
							}}
						</span>
					</span>
				</NuxtLink>
			</template>
			<button
				v-if="chat"
				type="button"
				:aria-label="$t('chat.info')"
				aria-haspopup="dialog"
				class="inline-flex size-11 hover-grow cursor-pointer items-center justify-center rounded-pill bg-paper text-ink focus-visible:outline-2 focus-visible:outline-ink"
				@click="menuOpen = true"
			>
				<Icon name="nav:info" class="size-6" aria-hidden="true" />
			</button>
		</NavHeader>

		<!-- 403 (not going) and other errors; 404 shows the error page -->
		<template v-if="error">
			<UiAlert type="error">{{ apiErrorMessage(error) }}</UiAlert>
			<UiButton :to="`/activities/${slug()}`">{{
				$t("chat.showActivity")
			}}</UiButton>
		</template>

		<template v-else-if="chat">
			<ChatMessages
				:messages="chat.messages"
				:me="chat.me"
				:now="now"
				:note="{
					at: chat.joinedAt,
					text: chat.isOwner
						? $t('chat.createdActivity')
						: $t('chat.joinedActivity'),
				}"
			/>

			<!-- When the chat is deleted, who can be in it and where to meet
			     (when is in the header), in one paper card like the activity
			     page's info rows -->
			<UiDialog v-model:open="menuOpen" :title="$t('common.chat')">
				<div class="rounded-card bg-paper px-4 py-2">
					<ActivityInfoRow
						icon="nav:clock"
						:title="deleted"
						:detail="$t('chat.ttlDetail', { hours: CHAT_TTL_HOURS })"
					/>
					<ActivityInfoRow
						icon="nav:lock"
						:title="$t('chat.privateChat')"
						:detail="$t('chat.privateChatText')"
					/>
					<ActivityInfoRow
						v-if="chat.activity.point"
						icon="nav:map-pin"
						:title="$t('activity.meetingPoint')"
						:detail="place ?? $t('activity.location.pinned')"
					>
						<button
							type="button"
							aria-haspopup="dialog"
							class="flex h-11 shrink-0 hover-grow items-center gap-2 rounded-pill bg-cream pr-4 pl-3 text-sm font-bold text-ink"
							@click="openRoute"
						>
							<Icon name="nav:send" class="size-5" aria-hidden="true" />
							{{ $t("activity.route.label") }}
						</button>
					</ActivityInfoRow>
				</div>
			</UiDialog>
			<ActivityRouteDialog
				v-if="chat.activity.point"
				v-model:open="routeOpen"
				:point="chat.activity.point"
			/>

			<ChatComposer :send="send" />
		</template>
		<UiSkeleton v-else />
	</div>
</template>
