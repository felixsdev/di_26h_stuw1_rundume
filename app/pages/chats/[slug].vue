<script setup lang="ts">
// The chat of an activity, only for people going. Header: the activity's
// cover, name, who's going and when (taps lead to the activity), … for more.
// Below it the meeting point (its town) with a route link, then the messages
// (ChatMessages) with a note where you joined. New ones come in live (useChat).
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

			<ChatMessages
				:messages="chat.messages"
				:me="chat.me"
				:now="now"
				:note="{
					at: chat.joinedAt,
					text: chat.isOwner ? 'You created the event' : 'You joined the event',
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
