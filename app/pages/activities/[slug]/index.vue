<script setup lang="ts">
// A hero photo (UiHero, like profiles) with the title, then the
// description, a paper info card (date, who's going), who organizes it, the meeting point
// (map preview), the mood and the actions on a bar at the bottom (Share last). With actions
// the page has no bottom nav (focus layout).
// Join requests are answered on /notifications (the bell)
// Dates in the app's language
const { formatActivityWhen, formatActivityTime } = useDates();

const route = useRoute();

// [slug] matches a single route segment, so it is always a string
const slug = () => route.params.slug as string;

// Pass a getter, so the data is refetched when the slug changes
const { activity, error, refresh } = await useActivity(slug);
const { deleteActivity } = useActivityActions();
const { join, leave } = useParticipationActions();
const { user } = useAuth();

// The layout follows hasAction (below), see the <NuxtLayout> in the template
definePageMeta({ layout: false });

throwIfNotFound(error);

// Getter so the title updates once the data has loaded
const { t } = useI18n();
useHead({
	title: () => activity.value?.name,
});

// For search results and link previews (CLAUDE/SEO.md). Logged out, the page
// shows no people (activities/[slug].get.ts), so neither do these.
// The date as words, not "Tomorrow": search results and previews are kept for
// a while. Cut to about what a search result shows
const url = useRequestURL();
const summary = computed(() => {
	const a = activity.value;
	if (!a) return undefined;
	const text = [formatActivityTime(a.starts_at, a.ends_at), a.description]
		.filter(Boolean)
		.join(". ");
	return text.length > 155 ? `${text.slice(0, 154).trimEnd()}…` : text;
});
useSeoMeta({
	description: () => summary.value,
	ogTitle: () => activity.value?.name,
	ogDescription: () => summary.value,
	ogImage: () => activity.value?.photo ?? undefined,
	twitterCard: () =>
		activity.value?.photo ? "summary_large_image" : "summary",
});
// Event data for search engines, only while it can still be joined.
// Escaped "<": the description must not end the script tag
// Docs: https://developers.google.com/search/docs/appearance/structured-data/event
const eventData = computed(() => {
	const a = activity.value;
	if (!a || a.isOver) return null;
	return JSON.stringify({
		"@context": "https://schema.org",
		"@type": "Event",
		name: a.name,
		description: a.description || undefined,
		startDate: a.starts_at,
		endDate: a.ends_at ?? undefined,
		image: a.photo ?? undefined,
		url: `${url.origin}/activities/${slug()}`,
		eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
		eventStatus: "https://schema.org/EventScheduled",
		location:
			a.lat == null || a.lng == null
				? undefined
				: {
						"@type": "Place",
						geo: {
							"@type": "GeoCoordinates",
							latitude: a.lat,
							longitude: a.lng,
						},
					},
	}).replaceAll("<", "\\u003c");
});
useHead(
	computed(() => ({
		link: [{ rel: "canonical", href: `${url.origin}/activities/${slug()}` }],
		script: eventData.value
			? [{ type: "application/ld+json", innerHTML: eventData.value }]
			: [],
	})),
);

// Delete asks in a popup first
const deleteOpen = ref(false);
const { run: runDelete, pending: deleting, error: deleteError } = useAction();
const openDelete = () => {
	deleteError.value = "";
	deleteOpen.value = true;
};
const onDelete = () =>
	runDelete(async () => {
		await deleteActivity(slug());
		// Replace, so Back doesn't return to the deleted activity
		await navigateTo("/calendar", { replace: true });
	});

// Taken on the server and reused in the browser, so "Today" matches
const now = useNow("activity");

// Its chat: for the creator and who joined, until it is deleted (chat.ts)
const canChat = computed(() => {
	const a = activity.value;
	if (!a || !(a.isOwner || a.myStatus === "accepted")) return false;
	return isChatOpen(a, Date.parse(now.value));
});

// Share alone in the action bar (declined request): with its label
const alone = computed(
	() =>
		!!user.value &&
		!activity.value?.isOwner &&
		activity.value?.myStatus === "declined",
);

// The levels for the mood pills
const moods = computed(
	() =>
		Object.fromEntries(
			MOODS.map(({ key }) => [key, activity.value?.[key] ?? MOOD_MIN]),
		) as MoodFilter,
);

// Popup with everyone going, opened from the pill in the info card
const goingOpen = ref(false);

// Who's going row: "4 of 8 joined" + "4 spots left", or "3 joined" +
// "Open to all"
const spots = computed(() => {
	if (!activity.value) return { count: "", rest: "" };
	const { participantCount, max_participants, full } = activity.value;
	if (max_participants === null)
		return {
			count: t("activity.spots.joined", { n: participantCount }),
			rest: t("activity.spots.openToAll"),
		};
	const left = max_participants - participantCount;
	return {
		count: t("activity.spots.joinedOf", {
			n: participantCount,
			max: max_participants,
		}),
		rest: full ? t("activity.spots.full") : t("activity.spots.left", left),
	};
});

// The pin, for the meeting point section (null: none set)
const point = computed<MapPoint | null>(() => {
	const { lat, lng } = activity.value ?? {};
	return lat == null || lng == null ? null : { lat, lng };
});

// Date row of the info card: "Tomorrow, 18:00-20:00"
const dateLine = computed(() =>
	activity.value
		? formatActivityWhen(
				activity.value.starts_at,
				activity.value.ends_at,
				now.value,
			)
		: "",
);

// Whether there is an action at the bottom: always once loaded, Share is
// always there (a declined request only gets Share)
const hasAction = computed(() => !!activity.value);

// Request to join opens into a small panel for a message. Leaving and
// withdrawing ask in a popup first
const panel = ref<"request" | null>(null);
const leaveOpen = ref(false);

// Join and leave share one loading state and error message
const busy = ref(false);
const actionError = ref("");

// Optimistic: the page shows the expected result (expected) right away and
// saves in the background. Then the server's state is loaded quietly (no
// await), e.g. the real ids. On an error the page goes back and says why;
// someone else may have taken the last spot, so it loads the current state too.
// Returns whether it was saved
const run = async (
	action: () => Promise<unknown>,
	expected: (activity: ActivityDetail) => ActivityDetail,
) => {
	const before = activity.value;
	if (!before) return false;
	busy.value = true;
	actionError.value = "";
	activity.value = expected(before);
	try {
		await action();
		return true;
	} catch (error) {
		activity.value = before;
		actionError.value = apiErrorMessage(error);
		return false;
	} finally {
		busy.value = false;
		refresh();
	}
};

// The own username for the avatars after joining. Usually loaded already
// (the header's profile button uses the same data)
const { profile } = user.value
	? await useProfile()
	: { profile: ref<Profile | null>(null) };

// The expected states after each action, the same the API will send
const withCount = (a: ActivityDetail, count: number): ActivityDetail => ({
	...a,
	participantCount: count,
	full: a.max_participants !== null && count >= a.max_participants,
});
const joined = (a: ActivityDetail): ActivityDetail =>
	a.requires_approval
		? { ...a, myStatus: "pending", blocked: [] }
		: {
				...withCount(a, a.participantCount + 1),
				myStatus: "accepted",
				blocked: [],
				participants: [
					...a.participants,
					{
						username: profile.value?.username ?? "",
						photo: profile.value?.photo ?? null,
						status: "accepted",
						isMe: true,
					},
				],
			};
const left = (a: ActivityDetail): ActivityDetail => ({
	...(a.myStatus === "accepted" ? withCount(a, a.participantCount - 1) : a),
	myStatus: null,
	participants: a.participants.filter((participant) => !participant.isMe),
});
// Optional message for the owner, only shown when a request is needed.
// Cleared once sent, kept when it failed
const requestMessage = ref("");
// Toast after joining without a request (that adds you to the chat)
const joinedToast = ref(false);
const onJoin = async () => {
	const needsRequest = activity.value?.requires_approval;
	const message = needsRequest ? requestMessage.value : undefined;
	panel.value = null;
	if (!(await run(() => join(slug(), message), joined))) return;
	requestMessage.value = "";
	if (!needsRequest) joinedToast.value = true;
};
// Join (or Request to join): when someone the viewer blocked is going, a
// popup asks first (anyway: true once they confirmed it)
const blockedOpen = ref(false);
const startJoin = (anyway = false) => {
	const a = activity.value;
	if (!a) return;
	if (!anyway && a.blocked.length > 0) {
		blockedOpen.value = true;
		return;
	}
	blockedOpen.value = false;
	if (a.requires_approval) panel.value = "request";
	else onJoin();
};
// Withdrawing a request asks first, like leaving
const withdrawOpen = ref(false);
const onWithdraw = () => {
	withdrawOpen.value = false;
	run(() => leave(slug()), left);
};
const onLeave = () => {
	leaveOpen.value = false;
	run(() => leave(slug()), left);
};
</script>

<template>
	<div>
		<NuxtLayout :name="hasAction ? 'focus' : 'default'">
			<NavHeader back="/categories" transparent :profile="false" />

			<UiAlert v-if="error" type="error" class="mt-4">
				{{ apiErrorMessage(error) }}
			</UiAlert>

			<template v-else-if="activity">
				<!-- Hero, like profiles. -mt-17 undoes the page padding and the
			     header row, so it starts at the top of the screen, behind the
			     fixed header -->
				<UiHero
					:title="activity.name"
					:photo="activity.photo"
					:icon="activity.icon"
					class="-mt-17 motion-safe:animate-fade-in"
				>
					<!-- Right under the title like the profile bio (text-intro), no heading or card (12 px with the
				     hero's 4 px gap) -->
					<p
						v-if="activity.description"
						class="pt-2 text-intro font-medium whitespace-pre-line text-ink"
					>
						{{ activity.description }}
					</p>
				</UiHero>

				<!-- 24 px under the title, sections 32 px apart, each heading 12 px
			     above its card (styleguide) -->
				<div class="mt-6 space-y-8 motion-safe:animate-fade-in">
					<UiDialog v-model:open="goingOpen" :title="$t('activity.whosGoing')">
						<ul class="rounded-card bg-paper px-4 py-1">
							<!-- Like the organizer row: only the round buttons are links,
							     their profile and the direct chat (none on your own row) -->
							<li
								v-for="participant in activity.participants"
								:key="participant.username"
								class="flex min-h-12 items-center gap-4 py-3"
							>
								<UiAvatar
									:name="participant.username"
									:photo="participant.photo"
									class="size-10 text-base"
								/>
								<!-- Name with the creator tag right after it, the buttons at
								     the end -->
								<div class="flex min-w-0 flex-1 items-center gap-2">
									<span class="min-w-0 truncate text-base font-bold">
										{{ participant.username }}
									</span>
									<UiTag
										v-if="participant.status === 'owner'"
										type="info"
										class="shrink-0"
									>
										{{ $t("activity.creator") }}
									</UiTag>
									<UiTag v-if="participant.isMe" type="dark" class="shrink-0">
										{{ $t("activity.you") }}
									</UiTag>
								</div>
								<!-- No buttons on your own row -->
								<div v-if="!participant.isMe" class="flex shrink-0 gap-2">
									<NuxtLink
										:to="userUrl(participant.username)"
										:aria-label="
											$t('chat.profileOf', {
												username: participant.username,
											})
										"
										class="grid size-11 hover-grow place-items-center rounded-pill bg-cream text-ink focus-visible:outline-2 focus-visible:outline-ink"
										@click="goingOpen = false"
									>
										<Icon
											name="nav:profile"
											class="size-5"
											aria-hidden="true"
										/>
									</NuxtLink>
									<NuxtLink
										:to="directChatUrl(participant.username)"
										:aria-label="
											$t('activity.chatWith', {
												username: participant.username,
											})
										"
										class="grid size-11 hover-grow place-items-center rounded-pill bg-cream text-ink focus-visible:outline-2 focus-visible:outline-ink"
										@click="goingOpen = false"
									>
										<Icon name="nav:chats" class="size-5" aria-hidden="true" />
									</NuxtLink>
								</div>
							</li>
						</ul>
					</UiDialog>

					<div class="rounded-card bg-paper px-4 py-2">
						<ActivityInfoRow icon="nav:calendar" :title="dateLine">
							<UiTag v-if="activity.isOver" type="dark">{{
								$t(
									activity.isFinished
										? "activity.finished"
										: "activity.started",
								)
							}}</UiTag>
							<!-- A plain link to the .ics file: the browser hands it to the
							     device's calendar app (not a route, so no NuxtLink) -->
							<a
								v-else
								:href="activityCalendarUrl(activity.slug)"
								class="flex h-11 shrink-0 hover-grow items-center rounded-pill bg-cream px-4 text-sm font-bold text-ink focus-visible:outline-2 focus-visible:outline-ink"
							>
								{{ $t("activity.addToCalendar") }}
							</a>
						</ActivityInfoRow>
						<!-- Who's going: a cream pill opens the list, like the Route pill -->
						<ActivityInfoRow
							icon="nav:users"
							:title="spots.count"
							:detail="spots.rest"
						>
							<!-- Logged out the API sends no people (public page): log in first -->
							<NuxtLink
								v-if="!user"
								to="/login"
								class="flex h-11 shrink-0 hover-grow items-center rounded-pill bg-cream px-4 text-sm font-bold text-ink focus-visible:outline-2 focus-visible:outline-ink"
							>
								{{ $t("activity.logInToView") }}
							</NuxtLink>
							<button
								v-else
								type="button"
								class="flex h-11 shrink-0 hover-grow cursor-pointer items-center rounded-pill bg-cream px-4 text-sm font-bold text-ink focus-visible:outline-2 focus-visible:outline-ink"
								@click="goingOpen = true"
							>
								{{ $t("activity.viewParticipants") }}
							</button>
						</ActivityInfoRow>
						<!-- Posted in a group: its name, the pill opens it -->
						<ActivityInfoRow
							v-if="activity.group"
							icon="nav:chats"
							:title="activity.group.name"
							:detail="
								activity.membersOnly
									? $t('activity.groupMembersOnly')
									: $t('activity.form.group')
							"
						>
							<!-- The group's overview. Non-members (a public group) are
							     sent on from there to its join view -->
							<NuxtLink
								:to="`/chats/groups/${activity.group.slug}/info`"
								class="flex h-11 shrink-0 hover-grow items-center rounded-pill bg-cream px-4 text-sm font-bold text-ink focus-visible:outline-2 focus-visible:outline-ink"
							>
								{{ $t("activity.showGroup") }}
							</NuxtLink>
						</ActivityInfoRow>
						<!-- The creator, laid out like the rows above with their avatar
					     as the icon. Only the round buttons are links: their profile
					     and the direct chat (none on the own activity) -->
						<div v-if="activity.organizer" class="flex items-center gap-4 py-2">
							<UiAvatar
								:name="activity.organizer.username"
								:photo="activity.organizer.photo"
								class="size-12 shrink-0 text-section"
							/>
							<div class="min-w-0 flex-1">
								<p class="text-base font-bold">
									{{ $t("activity.organizer") }}
								</p>
								<p class="truncate text-sm text-muted">
									{{ activity.organizer.username }}
								</p>
							</div>
							<div v-if="!activity.isOwner" class="flex shrink-0 gap-2">
								<NuxtLink
									:to="userUrl(activity.organizer.username)"
									:aria-label="
										$t('chat.profileOf', {
											username: activity.organizer.username,
										})
									"
									class="grid size-11 hover-grow place-items-center rounded-pill bg-cream text-ink focus-visible:outline-2 focus-visible:outline-ink"
								>
									<Icon name="nav:profile" class="size-5" aria-hidden="true" />
								</NuxtLink>
								<NuxtLink
									:to="directChatUrl(activity.organizer.username)"
									:aria-label="
										$t('activity.chatWith', {
											username: activity.organizer.username,
										})
									"
									class="grid size-11 hover-grow place-items-center rounded-pill bg-cream text-ink focus-visible:outline-2 focus-visible:outline-ink"
								>
									<Icon name="nav:chats" class="size-5" aria-hidden="true" />
								</NuxtLink>
							</div>
						</div>
					</div>

					<section v-if="point" class="space-y-3">
						<h2 class="type-section">{{ $t("activity.meetingPoint") }}</h2>
						<ActivityMeetingPoint :point="point" />
					</section>

					<section class="space-y-3">
						<h2 class="type-section">{{ $t("activity.form.mood") }}</h2>
						<!-- The same pills as in the activity form, only shown -->
						<div class="rounded-card bg-paper p-4">
							<MoodSliders
								:model-value="moods"
								:min="MOOD_MIN"
								on-paper
								readonly
							/>
						</div>
					</section>

					<!-- Safety reminder, last on every activity -->
					<ActivitySafetyNote />
				</div>

				<!-- The actions, on a bar at the bottom (no nav), side by side when there
			     are several (owner: Edit, or Delete once started). Opens into a card for a
			     request message -->
				<UiActionBar v-if="hasAction" fixed class="motion-safe:animate-fade-in">
					<UiAlert v-if="actionError" type="error">
						{{ actionError }}
					</UiAlert>
					<div v-if="panel" class="space-y-4 rounded-card bg-cream p-4">
						<UiTextarea
							v-model="requestMessage"
							:label="$t('activity.requestMessage')"
							rows="3"
							:maxlength="PARTICIPATION_MESSAGE_MAX"
						/>
						<div class="grid grid-cols-2 gap-2">
							<UiButton variant="soft" :disabled="busy" @click="panel = null">
								<Icon name="nav:close" class="size-5" aria-hidden="true" />
								{{ $t("common.cancel") }}
							</UiButton>
							<UiButton variant="primary" :disabled="busy" @click="onJoin">
								<Icon name="nav:send" class="size-5" aria-hidden="true" />
								{{ busy ? $t("common.sending") : $t("activity.sendRequest") }}
							</UiButton>
						</div>
					</div>

					<div v-else class="flex gap-2">
						<UiButton v-if="!user" to="/login" variant="primary" class="flex-1">
							<Icon name="nav:log-in" class="size-5" aria-hidden="true" />
							{{ $t("activity.signInToJoin") }}
						</UiButton>
						<!-- The API checks the owner again. Delete is at the bottom of
					     the edit page. A started activity can't be edited anymore,
					     only deleted, so then it shows here -->
						<template v-else-if="activity.isOwner">
							<UiButton
								v-if="activity.isOver"
								variant="soft"
								class="flex-1"
								@click="openDelete"
							>
								<Icon name="nav:trash" class="size-5" aria-hidden="true" />
								{{ $t("common.delete") }}
							</UiButton>
							<UiButton
								v-else
								:to="`/activities/${activity.slug}/edit`"
								variant="soft"
								class="flex-1"
							>
								<Icon name="nav:pencil" class="size-5" aria-hidden="true" />
								{{ $t("common.edit") }}
							</UiButton>
						</template>
						<UiButton
							v-else-if="activity.myStatus === 'accepted'"
							variant="soft"
							class="flex-1"
							@click="leaveOpen = true"
						>
							<Icon name="nav:log-out" class="size-5" aria-hidden="true" />
							{{ $t("activity.leave") }}
						</UiButton>
						<UiButton
							v-else-if="activity.myStatus === 'pending'"
							variant="soft"
							class="flex-1"
							:disabled="busy"
							@click="withdrawOpen = true"
						>
							<Icon name="nav:close" class="size-5" aria-hidden="true" />
							{{ busy ? $t("activity.withdrawing") : $t("activity.withdraw") }}
						</UiButton>
						<UiButton
							v-else-if="activity.myStatus !== 'declined'"
							variant="primary"
							class="flex-1"
							:disabled="busy || activity.isOver || activity.full"
							@click="startJoin()"
						>
							<!-- Started: clock, Full: people, Request: send, Join: + -->
							<Icon
								:name="
									activity.isOver
										? 'nav:clock'
										: activity.full
											? 'nav:users'
											: activity.requires_approval
												? 'nav:send'
												: 'nav:create'
								"
								class="size-5"
								aria-hidden="true"
							/>
							<template v-if="activity.isOver">{{
								$t(
									activity.isFinished
										? "activity.finished"
										: "activity.started",
								)
							}}</template>
							<template v-else-if="activity.full">{{
								$t("activity.spots.full")
							}}</template>
							<template v-else-if="activity.requires_approval">{{
								$t("activity.requestToJoin")
							}}</template>
							<template v-else>{{
								busy ? $t("activity.joining") : $t("activity.join")
							}}</template>
						</UiButton>
						<!-- The chat, next to the other actions (creator and who joined) -->
						<UiButton
							v-if="canChat"
							:to="`/chats/${activity.slug}`"
							variant="primary"
							class="flex-1"
						>
							<Icon name="nav:chats" class="size-5" aria-hidden="true" />
							{{ $t("common.chat") }}
						</UiButton>
						<!-- Share, last: icon only, with its label when alone (declined) -->
						<UiShareButton
							:icon="!alone"
							:class="{ 'flex-1': alone }"
							kind="activity"
							:title="activity.name"
							:path="`/activities/${activity.slug}`"
						/>
					</div>
				</UiActionBar>
				<!-- Just above the action bar -->
				<UiToast
					v-model:open="joinedToast"
					:title="$t('activity.joinedToast')"
					:text="$t('activity.joinedToastText')"
					class="bottom-[calc(var(--app-bottom)+env(safe-area-inset-bottom)+(--spacing(20)))]"
				/>

				<!-- Join with someone blocked, leave, withdraw and delete ask in a
				     popup first -->
				<UiDialog
					v-model:open="blockedOpen"
					:title="$t('activity.blockedTitle')"
				>
					<div class="space-y-4">
						<p class="text-base">
							{{
								$t("activity.blockedText", {
									names: activity.blocked.join(", "),
								})
							}}
						</p>
						<div class="grid grid-cols-2 gap-2">
							<UiButton :disabled="busy" @click="blockedOpen = false">
								{{ $t("common.cancel") }}
							</UiButton>
							<UiButton
								variant="primary"
								:disabled="busy"
								@click="startJoin(true)"
							>
								{{
									activity.requires_approval
										? $t("common.continue")
										: $t("activity.joinAnyway")
								}}
							</UiButton>
						</div>
					</div>
				</UiDialog>
				<UiDialog v-model:open="leaveOpen" :title="$t('activity.leaveTitle')">
					<div class="space-y-4">
						<p class="text-base">
							{{ $t("activity.leaveConfirm") }}
						</p>
						<div class="grid grid-cols-2 gap-2">
							<UiButton :disabled="busy" @click="leaveOpen = false">
								{{ $t("common.cancel") }}
							</UiButton>
							<UiButton
								variant="danger-solid"
								:disabled="busy"
								@click="onLeave"
							>
								{{ busy ? $t("activity.leaving") : $t("activity.yesLeave") }}
							</UiButton>
						</div>
					</div>
				</UiDialog>
				<UiDialog
					v-model:open="withdrawOpen"
					:title="$t('activity.withdrawTitle')"
				>
					<div class="space-y-4">
						<p class="text-base">
							{{ $t("activity.withdrawConfirm") }}
						</p>
						<div class="grid grid-cols-2 gap-2">
							<UiButton :disabled="busy" @click="withdrawOpen = false">
								{{ $t("common.cancel") }}
							</UiButton>
							<UiButton
								variant="danger-solid"
								:disabled="busy"
								@click="onWithdraw"
							>
								{{
									busy ? $t("activity.withdrawing") : $t("activity.yesWithdraw")
								}}
							</UiButton>
						</div>
					</div>
				</UiDialog>
				<UiDialog v-model:open="deleteOpen" :title="$t('activity.delete')">
					<div class="space-y-4">
						<p class="text-base">
							{{ $t("activity.deleteConfirm") }}
						</p>
						<UiAlert v-if="deleteError" type="error">{{ deleteError }}</UiAlert>
						<div class="grid grid-cols-2 gap-2">
							<UiButton :disabled="deleting" @click="deleteOpen = false">
								{{ $t("common.cancel") }}
							</UiButton>
							<UiButton
								variant="danger-solid"
								:disabled="deleting"
								@click="onDelete"
							>
								{{ deleting ? $t("common.deleting") : $t("common.yesDelete") }}
							</UiButton>
						</div>
					</div>
				</UiDialog>
			</template>
			<UiSkeleton v-else variant="hero" class="-mt-17" />
		</NuxtLayout>
	</div>
</template>
