<script setup lang="ts">
// The chat of an activity, only for people going. Header: the activity's
// cover, name, who's going and when (taps lead to the activity), … for more.
// Below it the meeting point (its address, as in the form) with a route
// link, then the messages (ChatMessages) with a note where you joined. New
// ones come in live (useChat).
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

// When it happens, like on the activity page: "Tomorrow, 18:00-20:00"
const when = computed(() => {
	const activity = chat.value?.activity;
	return activity
		? formatActivityWhen(activity.startsAt, activity.endsAt, now.value)
		: "";
});

// The address of the meeting point, the same lookup as ActivityLocationField
// so it reads like when the activity was created (Mapbox, only in the
// browser). Not found or failed: the bar just says "Pinned on the map"
const { nameOf } = usePlaceSearch({ addresses: true });
const { data: place } = useAsyncData(
	() => `chat-place-${slug()}`,
	async () => {
		const point = chat.value?.activity.point;
		return point ? await nameOf(point).catch(() => null) : null;
	},
	{ server: false, lazy: true, watch: [() => chat.value?.activity.point] },
);

// Popup to pick the maps app for directions to the pin (like the activity page)
const routeOpen = ref(false);

const menuOpen = ref(false);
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
							{{ chat.activity.participantCount }} going · {{ when }}
						</span>
					</span>
				</NuxtLink>
			</template>
			<button
				v-if="chat"
				type="button"
				aria-label="More"
				class="inline-flex size-11 hover-grow cursor-pointer items-center justify-center rounded-pill bg-paper text-ink focus-visible:outline-2 focus-visible:outline-ink"
				@click="menuOpen = true"
			>
				<Icon name="nav:more" class="size-6" aria-hidden="true" />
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
				v-if="chat.activity.point"
				class="sticky top-20 z-5 -mx-4 mt-3 bg-cream px-4 pt-1 pb-3"
			>
				<div class="flex items-center gap-4 rounded-small bg-sand px-4 py-3">
					<Icon
						name="nav:map-pin"
						class="size-5 shrink-0 text-ink"
						aria-hidden="true"
					/>
					<div class="min-w-0 flex-1">
						<p class="truncate text-base font-bold text-ink">Meeting point</p>
						<p class="truncate text-sm text-muted">
							{{ place ?? "Pinned on the map" }}
						</p>
					</div>
					<button
						type="button"
						aria-haspopup="dialog"
						@click="routeOpen = true"
						class="flex h-11 shrink-0 hover-grow items-center gap-2 rounded-pill bg-paper pr-4 pl-3 text-sm font-bold text-ink"
					>
						<Icon name="nav:send" class="size-5" aria-hidden="true" />
						Route
					</button>
				</div>
				<ActivityRouteDialog
					v-model:open="routeOpen"
					:point="chat.activity.point"
				/>
			</div>

			<ChatMessages
				:messages="chat.messages"
				:me="chat.me"
				:now="now"
				:note="{
					at: chat.joinedAt,
					text: chat.isOwner
						? 'You created the activity'
						: 'You joined the activity',
				}"
			/>

			<UiDialog v-model:open="menuOpen" title="Chat">
				<p class="text-base text-muted">
					Only people going see this chat. It is deleted on
					{{ formatActivityTime(chat.activity.expiresAt, null) }}.
				</p>
				<UiLinkRow :to="`/activities/${chat.activity.slug}`">
					Show activity
				</UiLinkRow>
			</UiDialog>

			<ChatComposer :send="send" />
		</template>
		<UiSkeleton v-else />
	</div>
</template>
