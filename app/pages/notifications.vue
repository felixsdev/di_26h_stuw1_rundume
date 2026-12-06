<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts. Focus layout: no
// bottom nav, and the header has no bell or profile button.
// The bell's list (<NavNotificationsButton>), newest first: friend requests,
// join requests on own activities and group invites (Accept / Decline right
// here), and answers to own requests and invites. New ones (since the last
// visit) carry an ink dot. Each can be removed (x top right). Cards about an
// activity or a group link to it as a whole. Opening the page marks everything as seen (badge goes away)
// Dates in the app's language
const { formatChatTime } = useDates();
definePageMeta({ middleware: "auth", layout: "focus" });

const { t } = useI18n();
useHead({
	title: () => t("nav.notifications"),
});

const { notifications, error } = await useNotifications();
const { markSeen, accept, decline, remove } = useNotificationActions();

// Taken on the server and reused in the browser, so the times match
const now = useNow("notifications");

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
		<NavHeader back="/" :title="$t('nav.notifications')" :profile="false" />

		<UiAlert v-if="error" type="error">{{ apiErrorMessage(error) }}</UiAlert>
		<template v-else-if="notifications">
			<UiAlert v-if="actionError" type="error">{{ actionError }}</UiAlert>
			<p v-if="!notifications.length" class="text-base text-muted">
				{{ $t("notifications.empty") }}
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
						:aria-label="$t('notifications.remove')"
						class="absolute top-0 right-0 grid size-11 hover-grow place-items-center rounded-pill text-muted focus-visible:outline-2 focus-visible:outline-ink disabled:cursor-default disabled:text-line"
						:disabled="busy"
						@click="run(() => remove(item))"
					>
						<Icon name="nav:close" class="size-5" aria-hidden="true" />
					</button>
					<div class="flex items-start gap-4">
						<!-- The picture repeats the name linked in the sentence: a tap
						     target only, skipped by keyboard and screen readers -->
						<div class="relative shrink-0">
							<NuxtLink
								v-if="'user' in item"
								:to="userUrl(item.user.username)"
								tabindex="-1"
								aria-hidden="true"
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
								tabindex="-1"
								aria-hidden="true"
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
								<span class="sr-only">{{ $t("notifications.new") }}</span>
							</span>
						</div>

						<div class="min-w-0 flex-1 pr-8">
							<!-- One sentence per type, the names as links in it -->
							<i18n-t
								:keypath="`notifications.${item.type}`"
								tag="p"
								scope="global"
								class="text-base text-ink"
							>
								<template v-if="'user' in item" #user>
									<NuxtLink
										:to="userUrl(item.user.username)"
										class="relative font-bold hover:underline active:underline"
										>{{ item.user.username }}</NuxtLink
									>
								</template>
								<template v-if="'activity' in item" #activity>
									<NuxtLink
										:to="`/activities/${item.activity.slug}`"
										class="relative font-bold hover:underline active:underline"
										>{{ item.activity.name }}</NuxtLink
									>
								</template>
								<template v-if="'group' in item" #group>
									<NuxtLink
										:to="`/chats/groups/${item.group.slug}`"
										class="relative font-bold hover:underline active:underline"
										>{{ item.group.name }}</NuxtLink
									>
								</template>
							</i18n-t>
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
						<p class="type-label">{{ $t("notifications.message") }}</p>
						<p class="text-base whitespace-pre-line">{{ item.message }}</p>
					</div>

					<div v-if="isDeclining(item)" class="relative space-y-2">
						<UiTextarea
							v-model="declineMessage"
							:label="$t('notifications.messageOptional')"
							rows="3"
							:maxlength="PARTICIPATION_MESSAGE_MAX"
						/>
						<div class="grid grid-cols-2 gap-2">
							<UiButton on-paper :disabled="busy" @click="decliningId = null">
								{{ $t("common.cancel") }}
							</UiButton>
							<UiButton
								variant="danger-solid"
								:disabled="busy"
								@click="sendDecline(item)"
							>
								{{ $t("notifications.declineRequest") }}
							</UiButton>
						</div>
					</div>
					<div
						v-else-if="isRequest(item)"
						class="relative grid grid-cols-2 gap-2"
					>
						<UiButton on-paper :disabled="busy" @click="onDecline(item)">
							{{ $t("notifications.decline") }}
						</UiButton>
						<UiButton
							variant="success"
							:disabled="busy"
							@click="answer(accept, item)"
						>
							{{ $t("profile.friend.accept") }}
						</UiButton>
					</div>
				</li>
			</ul>
		</template>
		<UiSkeleton v-else />
	</div>
</template>
