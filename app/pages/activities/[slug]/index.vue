<script setup lang="ts">
// Share button in the header, a hero photo (UiHero, like profiles) with the title, then the
// description, a paper info card (date, meeting point, who's going), who organizes it, the mood,
// the owner's open requests, and a bar fixed at the
// bottom (in place of the nav) with the actions

// No bottom nav (focus layout): the action bar sits at the bottom instead
definePageMeta({ layout: "focus" });

const route = useRoute();

// [slug] matches a single route segment, so it is always a string
const slug = () => route.params.slug as string;

// Pass a getter, so the data is refetched when the slug changes
const { activity, error, refresh } = await useActivity(slug);
const { deleteActivity } = useActivityActions();
const { join, leave, acceptRequest, declineRequest } =
	useParticipationActions();
const { user } = useAuth();

throwIfNotFound(error, "Activity not found");

// Getter so the title updates once the data has loaded
useHead({
	title: () => activity.value?.name,
});

// Delete asks in the action bar first (panel "delete")
const deleteError = ref("");
const deleting = ref(false);
const onDelete = async () => {
	deleting.value = true;
	deleteError.value = "";
	try {
		await deleteActivity(slug());
		// Replace, so Back doesn't return to the deleted activity
		await navigateTo("/calendar", { replace: true });
	} catch (error) {
		deleteError.value = apiErrorMessage(error);
	} finally {
		deleting.value = false;
	}
};

// Taken on the server and reused in the browser, so "Today" matches
const now = useState("activity-now", () => new Date().toISOString());

// Its chat: for the creator and who joined, until it is deleted (chat.ts)
const canChat = computed(() => {
	const a = activity.value;
	if (!a || !(a.isOwner || a.myStatus === "accepted")) return false;
	return isChatOpen(a, Date.parse(now.value));
});

// Who is in (creator included), without open requests
const going = computed(
	() =>
		activity.value?.participants.filter(
			(participant) => participant.status !== "pending",
		) ?? [],
);

// The levels for the mood pills
const moods = computed(
	() =>
		Object.fromEntries(
			MOODS.map(({ key }) => [key, activity.value?.[key] ?? MOOD_MIN]),
		) as MoodFilter,
);

// Popup with everyone going, opened from the avatars in the info card
const goingOpen = ref(false);

// Open requests, only sent to the owner
const requests = computed(
	() =>
		activity.value?.participants.filter(
			(participant) => participant.status === "pending",
		) ?? [],
);

// Who's going row: "4 of 8 joined" + "4 spots left", or "3 joined" +
// "Open to all"
const spots = computed(() => {
	if (!activity.value) return { count: "", rest: "" };
	const { participantCount, max_participants, full } = activity.value;
	if (max_participants === null)
		return { count: `${participantCount} joined`, rest: "Open to all" };
	const left = max_participants - participantCount;
	return {
		count: `${participantCount} of ${max_participants} joined`,
		rest: full ? "Full" : `${left} ${left === 1 ? "spot" : "spots"} left`,
	};
});

// Google Maps directions to the pin
// Docs: https://developers.google.com/maps/documentation/urls/get-started
const routeUrl = computed(() => {
	const { lat, lng } = activity.value ?? {};
	if (lat == null || lng == null) return null;
	return `https://www.google.com/maps/dir/?api=1&destination=${lat}%2C${lng}`;
});

// Date row of the info card: "Tomorrow · 18:00–20:00" and a line about where
// the user stands
const dateLine = computed(() =>
	activity.value
		? `${formatDayHeading(activity.value.starts_at, now.value)} · ${formatTimeRange(activity.value.starts_at, activity.value.ends_at)}`
		: "",
);
const statusLine = computed(() => {
	const a = activity.value;
	if (!a) return "";
	if (a.isOwner) return "Your activity";
	if (a.myStatus === "accepted") return "You're in";
	if (a.myStatus === "pending") return "Request sent, waiting for an answer";
	if (a.myStatus === "declined") return "Your request was declined";
	if (a.isOver) return "Has started";
	if (a.full) return "No spots left";
	// How joining works (the spots are in the who's going row)
	return a.requires_approval ? "Creator accepts requests" : "No request needed";
});

// Whether there is an action at the bottom (none for a declined request)
const hasAction = computed(() => {
	const a = activity.value;
	if (!a) return false;
	if (!user.value) return true;
	if (a.isOwner) return true;
	return a.myStatus !== "declined";
});

// The action opens into a small panel for a request message or to confirm
// leaving or deleting
const panel = ref<"request" | "leave" | "delete" | null>(null);

// Join, leave and remove share one loading state and error message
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
		? { ...a, myStatus: "pending" }
		: {
				...withCount(a, a.participantCount + 1),
				myStatus: "accepted",
				participants: [
					...a.participants,
					{
						// Placeholder until refresh brings the real row
						id: "me",
						username: profile.value?.username ?? "",
						photo: profile.value?.photo ?? null,
						status: "accepted",
						isMe: true,
						message: null,
					},
				],
			};
const left = (a: ActivityDetail): ActivityDetail => ({
	...(a.myStatus === "accepted" ? withCount(a, a.participantCount - 1) : a),
	myStatus: null,
	participants: a.participants.filter((participant) => !participant.isMe),
});
const accepted = (a: ActivityDetail, id: string): ActivityDetail => ({
	...withCount(a, a.participantCount + 1),
	participants: a.participants.map((participant) =>
		participant.id === id
			? { ...participant, status: "accepted" }
			: participant,
	),
});
const declined = (a: ActivityDetail, id: string): ActivityDetail => ({
	...a,
	participants: a.participants.filter((participant) => participant.id !== id),
});

// Optional message for the owner, only shown when a request is needed.
// Cleared once sent, kept when it failed
const requestMessage = ref("");
// Toast after joining without a request (that adds you to the group chat)
const joinedToast = ref(false);
const onJoin = async () => {
	const needsRequest = activity.value?.requires_approval;
	const message = needsRequest ? requestMessage.value : undefined;
	panel.value = null;
	if (!(await run(() => join(slug(), message), joined))) return;
	requestMessage.value = "";
	if (!needsRequest) joinedToast.value = true;
};
const onWithdraw = () => run(() => leave(slug()), left);
const onLeave = () => {
	panel.value = null;
	run(() => leave(slug()), left);
};
const onAccept = (participantId: string) =>
	run(
		() => acceptRequest(participantId),
		(a) => accepted(a, participantId),
	);
// Decline opens a message field under that request first, one at a time
const decliningId = ref<string | null>(null);
const declineMessage = ref("");
const startDecline = (participantId: string) => {
	decliningId.value = participantId;
	declineMessage.value = "";
};
const cancelDecline = () => {
	decliningId.value = null;
};
const onDecline = (participantId: string) => {
	const message = declineMessage.value;
	decliningId.value = null;
	run(
		() => declineRequest(participantId, message),
		(a) => declined(a, participantId),
	);
};
</script>

<template>
	<div>
		<NavHeader back="/categories" transparent>
			<UiShareButton
				v-if="activity"
				:title="activity.name"
				:path="`/activities/${activity.slug}`"
			/>
		</NavHeader>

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
			/>

			<!-- Sections 32 px apart (styleguide), the description is the first -->
			<div class="mt-8 space-y-8 motion-safe:animate-fade-in">
				<!-- The next thing after the title: bigger than the cards -->
				<p
					v-if="activity.description"
					class="text-intro font-medium whitespace-pre-line text-ink"
				>
					{{ activity.description }}
				</p>

				<UiDialog v-model:open="goingOpen" title="Who's going">
					<ul class="rounded-card bg-paper px-4">
						<li v-for="participant in going" :key="participant.id">
							<NuxtLink
								:to="`/users/${encodeURIComponent(participant.username)}`"
								class="flex min-h-12 items-center gap-4 py-3"
								@click="goingOpen = false"
							>
								<UiAvatar
									:name="participant.username"
									:photo="participant.photo"
									class="size-10 text-base"
								/>
								<span class="min-w-0 flex-1 truncate text-base font-bold">
									{{ participant.username }}
								</span>
								<UiTag v-if="participant.status === 'owner'" type="info">
									Creator
								</UiTag>
								<Icon
									name="nav:chevron-right"
									class="size-5 shrink-0 text-muted"
									aria-hidden="true"
								/>
							</NuxtLink>
						</li>
					</ul>
				</UiDialog>

				<div class="rounded-card bg-paper px-4">
					<ActivityInfoRow icon="nav:calendar" :title="dateLine">
						<template #detail>
							{{ statusLine }}
							<!-- The creator's reason, if they gave one -->
							<p
								v-if="
									activity.myStatus === 'declined' && activity.declineMessage
								"
								class="mt-1 whitespace-pre-line text-ink"
							>
								{{ activity.declineMessage }}
							</p>
						</template>
						<UiTag v-if="activity.isOver" type="dark">Started</UiTag>
					</ActivityInfoRow>
					<ActivityInfoRow
						v-if="routeUrl"
						icon="nav:map-pin"
						title="Meeting point"
						detail="Pinned on the map"
					>
						<a
							:href="routeUrl"
							target="_blank"
							rel="noopener noreferrer"
							class="flex h-11 shrink-0 hover-grow items-center gap-2 rounded-pill bg-cream pr-4 pl-3 text-sm font-bold text-ink"
						>
							<Icon name="nav:send" class="size-5" aria-hidden="true" />
							Route
						</a>
					</ActivityInfoRow>
					<!-- Who's going: a cream pill with the avatars opens the list,
					     like the Route pill above -->
					<ActivityInfoRow
						icon="nav:users"
						:title="spots.count"
						:detail="spots.rest"
					>
						<button
							type="button"
							class="flex h-11 shrink-0 hover-grow cursor-pointer items-center gap-2 rounded-pill bg-cream pr-4 pl-3 text-sm font-bold text-ink focus-visible:outline-2 focus-visible:outline-ink"
							@click="goingOpen = true"
						>
							<!-- Small avatars in place of Route's icon -->
							<span class="flex -space-x-1.5" aria-hidden="true">
								<UiAvatar
									v-for="participant in going.slice(0, 3)"
									:key="participant.id"
									:name="participant.username"
									:photo="participant.photo"
									class="size-6 border-2 border-cream text-xs"
								/>
							</span>
							All
						</button>
					</ActivityInfoRow>
				</div>

				<!-- The creator: the card opens their profile, the round button
				     the direct chat (not on the own activity) -->
				<section v-if="activity.organizer" class="space-y-4">
					<h2 class="font-display text-section font-bold text-ink">
						Organized by
					</h2>
					<div class="flex items-center gap-4 rounded-card bg-paper p-4">
						<NuxtLink
							:to="`/users/${encodeURIComponent(activity.organizer.username)}`"
							class="flex min-w-0 flex-1 hover-grow-card items-center gap-4"
						>
							<UiAvatar
								:name="activity.organizer.username"
								:photo="activity.organizer.photo"
								class="size-14 text-section"
							/>
							<span class="min-w-0">
								<span class="block truncate text-base font-bold">
									{{ activity.organizer.username }}
								</span>
								<span class="block truncate text-sm text-muted">
									{{ activity.organizer.location ?? "Creator" }}
								</span>
							</span>
						</NuxtLink>
						<NuxtLink
							v-if="!activity.isOwner"
							:to="`/chats/direct/${encodeURIComponent(activity.organizer.username)}`"
							:aria-label="`Chat with ${activity.organizer.username}`"
							class="grid size-11 shrink-0 hover-grow place-items-center rounded-pill bg-cream text-ink"
						>
							<Icon name="nav:chats" class="size-5" aria-hidden="true" />
						</NuxtLink>
					</div>
				</section>

				<section class="space-y-4">
					<h2 class="font-display text-section font-bold text-ink">Mood</h2>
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

				<!-- Only the owner sees open requests (the API checks this again),
				     until the activity has started -->
				<section
					v-if="activity.isOwner && !activity.isOver && requests.length"
					class="space-y-4"
				>
					<h2 class="font-display text-section font-bold text-ink">Requests</h2>

					<UiAlert v-if="actionError" type="error">{{ actionError }}</UiAlert>

					<ul class="rounded-card bg-paper px-4">
						<li
							v-for="participant in requests"
							:key="participant.id"
							class="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
						>
							<UiAvatar
								:name="participant.username"
								:photo="participant.photo"
								class="size-10 text-base"
							/>
							<NuxtLink
								:to="`/users/${encodeURIComponent(participant.username)}`"
								class="min-w-0 flex-1 truncate text-base font-bold hover:underline active:underline"
							>
								{{ participant.username }}
							</NuxtLink>
							<span v-if="decliningId !== participant.id" class="flex gap-2">
								<UiButton
									variant="danger"
									:disabled="busy"
									@click="startDecline(participant.id)"
								>
									Decline
								</UiButton>
								<UiButton
									variant="success"
									:disabled="busy || activity.full"
									@click="onAccept(participant.id)"
								>
									Accept
								</UiButton>
							</span>
							<div
								v-if="participant.message"
								class="w-full rounded-small bg-sand p-4"
							>
								<p class="text-sm text-muted">Message</p>
								<p class="text-base whitespace-pre-line">
									{{ participant.message }}
								</p>
							</div>
							<div
								v-if="decliningId === participant.id"
								class="w-full space-y-2"
							>
								<UiTextarea
									v-model="declineMessage"
									label="Message (optional)"
									rows="3"
									:maxlength="PARTICIPATION_MESSAGE_MAX"
								/>
								<div class="grid grid-cols-2 gap-2">
									<UiButton :disabled="busy" @click="cancelDecline">
										Cancel
									</UiButton>
									<UiButton
										variant="danger-solid"
										:disabled="busy"
										@click="onDecline(participant.id)"
									>
										{{ busy ? "Declining..." : "Decline request" }}
									</UiButton>
								</div>
							</div>
						</li>
					</ul>
				</section>
			</div>

			<!-- The actions, fixed at the bottom in place of the nav, side by side when there
			     are several (owner: Delete and Edit). Opens into a card for a
			     request message or to confirm leaving or deleting -->
			<UiActionBar v-if="hasAction" fixed class="motion-safe:animate-fade-in">
				<UiAlert v-if="!activity.isOwner && actionError" type="error">
					{{ actionError }}
				</UiAlert>
				<UiAlert v-if="panel === 'delete' && deleteError" type="error">
					{{ deleteError }}
				</UiAlert>
				<div v-if="panel" class="space-y-4 rounded-card bg-cream p-4">
					<UiTextarea
						v-if="panel === 'request'"
						v-model="requestMessage"
						label="Message to the creator (optional)"
						rows="3"
						:maxlength="PARTICIPATION_MESSAGE_MAX"
					/>
					<p v-else-if="panel === 'leave'" class="text-base font-bold">
						Leave this activity? If it's full or needs a request, you may not
						get back in.
					</p>
					<p v-else class="text-base font-bold">
						Delete this activity? This can't be undone.
					</p>
					<div class="grid grid-cols-2 gap-2">
						<UiButton :disabled="busy || deleting" @click="panel = null">
							{{ panel === "leave" ? "Stay" : "Cancel" }}
						</UiButton>
						<UiButton
							v-if="panel === 'delete'"
							variant="danger-solid"
							:disabled="deleting"
							@click="onDelete"
						>
							{{ deleting ? "Deleting..." : "Yes, delete" }}
						</UiButton>
						<UiButton
							v-else-if="panel === 'leave'"
							variant="danger-solid"
							:disabled="busy"
							@click="onLeave"
						>
							{{ busy ? "Leaving..." : "Yes, leave" }}
						</UiButton>
						<UiButton v-else variant="success" :disabled="busy" @click="onJoin">
							{{ busy ? "Sending..." : "Send request" }}
						</UiButton>
					</div>
				</div>

				<div v-else class="flex gap-2">
					<UiButton v-if="!user" to="/login" variant="primary" class="flex-1">
						Sign in to join
					</UiButton>
					<!-- The API checks the owner again. A started activity can't be
					     edited anymore, only deleted -->
					<template v-else-if="activity.isOwner">
						<UiButton
							on-paper
							variant="danger"
							class="flex-1"
							@click="
								deleteError = '';
								panel = 'delete';
							"
						>
							Delete
						</UiButton>
						<UiButton
							on-paper
							v-if="!activity.isOver"
							:to="`/activities/${activity.slug}/edit`"
							variant="primary"
							class="flex-1"
						>
							Edit
						</UiButton>
					</template>
					<UiButton
						on-paper
						v-else-if="activity.myStatus === 'accepted'"
						variant="danger"
						class="flex-1"
						@click="panel = 'leave'"
					>
						Leave
					</UiButton>
					<UiButton
						on-paper
						v-else-if="activity.myStatus === 'pending'"
						variant="danger"
						class="flex-1"
						:disabled="busy"
						@click="onWithdraw"
					>
						{{ busy ? "Withdrawing..." : "Withdraw request" }}
					</UiButton>
					<UiButton
						on-paper
						v-else
						variant="success"
						class="flex-1"
						:disabled="busy || activity.isOver || activity.full"
						@click="activity.requires_approval ? (panel = 'request') : onJoin()"
					>
						<template v-if="activity.isOver">Started</template>
						<template v-else-if="activity.full">Full</template>
						<template v-else-if="activity.requires_approval"
							>Request to join</template
						>
						<template v-else>{{ busy ? "Joining..." : "Join" }}</template>
					</UiButton>
					<!-- The chat, next to the other actions (creator and who joined) -->
					<UiButton
						v-if="canChat"
						on-paper
						:to="`/chats/${activity.slug}`"
						class="flex-1"
					>
						<Icon name="nav:chats" class="size-5" aria-hidden="true" />
						Chat
					</UiButton>
				</div>
			</UiActionBar>
			<!-- Just above the action bar -->
			<UiToast
				v-model:open="joinedToast"
				title="You're in!"
				text="We added you to the group chat."
				class="bottom-[calc(--spacing(20)+env(safe-area-inset-bottom))]"
			/>
		</template>
		<UiSkeleton v-else variant="hero" class="-mt-17" />
	</div>
</template>
