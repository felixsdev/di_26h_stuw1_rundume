<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts. Focus layout: no
// bottom nav, and the header has no bell or profile button.
// The bell's list (<NavNotificationsButton>), newest first: friend requests,
// join requests on own activities and group invites (Accept / Decline right
// here), and answers to own requests and invites. New ones (since the last
// visit) carry an ink dot. Each can be removed (x top right). Cards about an
// activity or a group link to it as a whole. Opening the page marks everything as seen (badge goes away)
definePageMeta({ middleware: "auth", layout: "focus" });

useHead({
	title: "Notifications",
});

const { notifications, error } = await useNotifications();
const { markSeen, accept, decline, remove } = useNotificationActions();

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

// While a request is being answered, all answer buttons wait
const { run, pending: busy, error: actionError } = useAction();

const answer = (
	action: (item: NotificationItem) => Promise<void>,
	item: NotificationItem,
) => run(() => action(item));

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
	item.type === "friend_request" ||
	item.type === "join_request" ||
	item.type === "group_invite";

// The whole card opens the activity or the group (links and buttons inside
// stay on top)
const cardUrl = (item: NotificationItem) =>
	"activity" in item
		? `/activities/${item.activity.slug}`
		: "group" in item
			? `/chats/groups/${item.group.slug}`
			: null;
</script>

<template>
	<div class="space-y-4">
		<NavHeader back="/" title="Notifications" :profile="false" />

		<UiAlert v-if="error" type="error">{{ apiErrorMessage(error) }}</UiAlert>
		<template v-else-if="notifications">
			<UiAlert v-if="actionError" type="error">{{ actionError }}</UiAlert>
			<p v-if="!notifications.length" class="text-base text-muted">
				Nothing new. Friend requests, group invites and requests to join your
				activities show up here.
			</p>
			<ul v-else class="space-y-2">
				<li
					v-for="item in notifications"
					:key="item.key"
					class="relative space-y-3 rounded-card bg-paper p-4 motion-safe:animate-fade-in"
					:class="{ 'hover-grow-card': cardUrl(item) && !isRequest(item) }"
				>
					<NuxtLink
						v-if="cardUrl(item)"
						:to="cardUrl(item)!"
						class="absolute inset-0 rounded-card focus-visible:outline-2 focus-visible:outline-ink"
						tabindex="-1"
						aria-hidden="true"
					/>
					<button
						type="button"
						aria-label="Remove notification"
						class="absolute top-2 right-2 grid size-8 hover-grow place-items-center rounded-pill text-muted focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-50"
						:disabled="busy"
						@click="run(() => remove(item))"
					>
						<Icon name="nav:close" class="size-4" aria-hidden="true" />
					</button>
					<div class="flex items-start gap-4">
						<div class="relative shrink-0">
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
							<span
								v-if="item.unread"
								class="absolute -top-0.5 -right-0.5 size-3 rounded-pill bg-ink ring-2 ring-paper"
							>
								<span class="sr-only">New</span>
							</span>
						</div>

						<div class="min-w-0 flex-1 pr-6">
							<p class="text-base text-ink">
								<template v-if="item.type === 'friend_request'">
									<NuxtLink
										:to="userUrl(item.user.username)"
										class="relative font-bold hover:underline active:underline"
										>{{ item.user.username }}</NuxtLink
									>
									wants to be your friend
								</template>
								<template v-else-if="item.type === 'join_request'">
									<NuxtLink
										:to="userUrl(item.user.username)"
										class="relative font-bold hover:underline active:underline"
										>{{ item.user.username }}</NuxtLink
									>
									wants to join
									<NuxtLink
										:to="`/activities/${item.activity.slug}`"
										class="relative font-bold hover:underline active:underline"
										>{{ item.activity.name }}</NuxtLink
									>
								</template>
								<template v-else-if="item.type === 'friend_accepted'">
									<NuxtLink
										:to="userUrl(item.user.username)"
										class="relative font-bold hover:underline active:underline"
										>{{ item.user.username }}</NuxtLink
									>
									accepted your friend request
								</template>
								<template
									v-else-if="
										item.type === 'group_invite' ||
										item.type === 'group_invite_accepted'
									"
								>
									<NuxtLink
										:to="userUrl(item.user.username)"
										class="relative font-bold hover:underline active:underline"
										>{{ item.user.username }}</NuxtLink
									>
									{{
										item.type === "group_invite"
											? "invited you to"
											: "accepted your invite to"
									}}
									<NuxtLink
										:to="`/chats/groups/${item.group.slug}`"
										class="relative font-bold hover:underline active:underline"
										>{{ item.group.name }}</NuxtLink
									>
								</template>
								<template v-else>
									Your request to join
									<NuxtLink
										:to="`/activities/${item.activity.slug}`"
										class="relative font-bold hover:underline active:underline"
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
					</div>

					<div
						v-if="
							(item.type === 'join_request' || item.type === 'join_declined') &&
							item.message
						"
						class="rounded-small bg-sand p-4"
					>
						<p class="type-label">Message</p>
						<p class="text-base whitespace-pre-line">{{ item.message }}</p>
					</div>

					<div v-if="isDeclining(item)" class="relative space-y-2">
						<UiTextarea
							v-model="declineMessage"
							label="Message (optional)"
							rows="3"
							:maxlength="PARTICIPATION_MESSAGE_MAX"
						/>
						<div class="grid grid-cols-2 gap-2">
							<UiButton on-paper :disabled="busy" @click="decliningId = null">
								Cancel
							</UiButton>
							<UiButton
								variant="danger-solid"
								:disabled="busy"
								@click="sendDecline(item)"
							>
								Decline request
							</UiButton>
						</div>
					</div>
					<div
						v-else-if="isRequest(item)"
						class="relative grid grid-cols-2 gap-2"
					>
						<UiButton on-paper :disabled="busy" @click="onDecline(item)">
							Decline
						</UiButton>
						<UiButton
							variant="success"
							:disabled="busy"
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
