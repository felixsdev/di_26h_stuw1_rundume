<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
// The bell's list, newest first: friend requests and join requests on own
// activities (Accept / Decline right here), and answers to own requests.
// New ones (since the last visit) carry an ink dot. Opening the page marks
// everything as seen, so the badge goes away
definePageMeta({ middleware: "auth" });

useHead({
	title: "Notifications",
});

const { notifications, error } = await useNotifications();
const { markSeen, accept, decline } = useNotificationActions();

// Taken on the server and reused in the browser, so the times match
const now = useState("notifications-now", () => new Date().toISOString());

// Once the list is shown (in the browser). Errors only keep the badge
let marked = false;
onMounted(() =>
	watch(
		notifications,
		(list) => {
			if (!list || marked) return;
			marked = true;
			markSeen().catch(() => {});
		},
		{ immediate: true },
	),
);

// The request being answered, its buttons wait
const busy = ref<NotificationItem | null>(null);
const actionError = ref("");

const answer = async (
	action: (item: NotificationItem) => Promise<void>,
	item: NotificationItem,
) => {
	busy.value = item;
	actionError.value = "";
	try {
		await action(item);
	} catch (error) {
		actionError.value = apiErrorMessage(error);
	} finally {
		busy.value = null;
	}
};

// Declining a join request opens a message field in its card first (one at
// a time), the message goes to the person who asked. Friend requests are
// declined right away
const decliningId = ref<string | null>(null);
const declineMessage = ref("");
const onDecline = (item: NotificationItem) => {
	if (item.type !== "join_request") return answer(decline, item);
	decliningId.value = item.id;
	declineMessage.value = "";
};
const sendDecline = (item: NotificationItem) => {
	const message = declineMessage.value.trim() || undefined;
	decliningId.value = null;
	return answer((it) => decline(it, message), item);
};
const isDeclining = (item: NotificationItem) =>
	item.type === "join_request" && decliningId.value === item.id;

const isRequest = (item: NotificationItem) =>
	item.type === "friend_request" || item.type === "join_request";

const userUrl = (username: string) => `/users/${encodeURIComponent(username)}`;
</script>

<template>
	<div class="space-y-4">
		<NavHeader back="/" title="Notifications" />

		<UiAlert v-if="error" type="error">{{ apiErrorMessage(error) }}</UiAlert>
		<template v-else-if="notifications">
			<UiAlert v-if="actionError" type="error">{{ actionError }}</UiAlert>
			<p v-if="!notifications.length" class="text-base text-muted">
				Nothing new. Friend requests and requests to join your activities show
				up here.
			</p>
			<ul v-else class="space-y-2">
				<li
					v-for="item in notifications"
					:key="`${item.type}-${item.at}-${'user' in item ? item.user.username : item.activity.slug}`"
					class="relative space-y-3 rounded-card bg-paper p-4 motion-safe:animate-fade-in"
				>
					<div class="flex items-start gap-4">
						<NuxtLink
							v-if="'user' in item"
							:to="userUrl(item.user.username)"
							class="shrink-0 hover-grow rounded-pill focus-visible:outline-2 focus-visible:outline-ink"
						>
							<UiAvatar
								:name="item.user.username"
								:photo="item.user.photo"
								class="size-12 text-base"
							/>
						</NuxtLink>
						<NuxtLink
							v-else
							:to="`/activities/${item.activity.slug}`"
							class="shrink-0 hover-grow rounded-pill focus-visible:outline-2 focus-visible:outline-ink"
						>
							<ActivityCover
								:photo="item.activity.photo"
								:icon="item.activity.icon"
								class="size-12 rounded-pill"
							/>
						</NuxtLink>

						<div class="min-w-0 flex-1 pr-4">
							<p class="text-base text-ink">
								<template v-if="item.type === 'friend_request'">
									<NuxtLink
										:to="userUrl(item.user.username)"
										class="font-bold hover:underline"
										>{{ item.user.username }}</NuxtLink
									>
									wants to be your friend
								</template>
								<template v-else-if="item.type === 'join_request'">
									<NuxtLink
										:to="userUrl(item.user.username)"
										class="font-bold hover:underline"
										>{{ item.user.username }}</NuxtLink
									>
									wants to join
									<NuxtLink
										:to="`/activities/${item.activity.slug}`"
										class="font-bold hover:underline"
										>{{ item.activity.name }}</NuxtLink
									>
								</template>
								<template v-else-if="item.type === 'friend_accepted'">
									<NuxtLink
										:to="userUrl(item.user.username)"
										class="font-bold hover:underline"
										>{{ item.user.username }}</NuxtLink
									>
									accepted your friend request
								</template>
								<template v-else>
									Your request to join
									<NuxtLink
										:to="`/activities/${item.activity.slug}`"
										class="font-bold hover:underline"
										>{{ item.activity.name }}</NuxtLink
									>
									was
									{{ item.type === "join_accepted" ? "accepted" : "declined" }}
								</template>
							</p>
							<p class="text-sm text-muted">
								{{ formatChatTime(item.at, now) }}
							</p>
						</div>
						<span
							v-if="item.unread"
							class="absolute top-4 right-4 size-2.5 rounded-pill bg-ink"
							aria-label="New"
						/>
					</div>

					<div
						v-if="
							(item.type === 'join_request' || item.type === 'join_declined') &&
							item.message
						"
						class="rounded-small bg-sand p-4"
					>
						<p class="text-sm text-muted">Message</p>
						<p class="text-base whitespace-pre-line">{{ item.message }}</p>
					</div>

					<div v-if="isDeclining(item)" class="space-y-2">
						<UiTextarea
							v-model="declineMessage"
							label="Message (optional)"
							rows="3"
							:maxlength="PARTICIPATION_MESSAGE_MAX"
						/>
						<div class="grid grid-cols-2 gap-2">
							<UiButton
								on-paper
								:disabled="busy !== null"
								@click="decliningId = null"
							>
								Cancel
							</UiButton>
							<UiButton
								variant="danger-solid"
								:disabled="busy !== null"
								@click="sendDecline(item)"
							>
								Decline request
							</UiButton>
						</div>
					</div>
					<div v-else-if="isRequest(item)" class="grid grid-cols-2 gap-2">
						<UiButton
							on-paper
							:disabled="busy !== null"
							@click="onDecline(item)"
						>
							Decline
						</UiButton>
						<UiButton
							variant="success"
							:disabled="busy !== null"
							@click="answer(accept, item)"
						>
							Accept
						</UiButton>
					</div>
				</li>
			</ul>
		</template>
		<UiSkeleton v-else />
	</div>
</template>
