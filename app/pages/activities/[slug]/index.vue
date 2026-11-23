<script setup lang="ts">
// A hero photo spot (gray placeholder, activities have no photos yet), a
// cream panel over it with chips, title, description, who's going (avatars),
// a white info card, the owner's open requests, and a bar above the bottom
// nav with the date and the main action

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

// Delete asks inside the page first
const confirmingDelete = ref(false);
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

// Who is in (creator included), without open requests
const going = computed(
	() =>
		activity.value?.participants.filter(
			(participant) => participant.status !== "pending",
		) ?? [],
);

// Open requests, only sent to the owner
const requests = computed(
	() =>
		activity.value?.participants.filter(
			(participant) => participant.status === "pending",
		) ?? [],
);

// "4 of 8 joined" (avatar row) + "4 spots left" (bar), or "3 joined" +
// "open to all"
const spots = computed(() => {
	if (!activity.value) return { count: "", rest: "" };
	const { participantCount, max_participants, full } = activity.value;
	if (max_participants === null)
		return { count: `${participantCount} joined`, rest: "open to all" };
	const left = max_participants - participantCount;
	return {
		count: `${participantCount} of ${max_participants} joined`,
		rest: full ? "full" : `${left} ${left === 1 ? "spot" : "spots"} left`,
	};
});

// Google Maps directions to the pin
// Docs: https://developers.google.com/maps/documentation/urls/get-started
const routeUrl = computed(() => {
	const { lat, lng } = activity.value ?? {};
	if (lat == null || lng == null) return null;
	return `https://www.google.com/maps/dir/?api=1&destination=${lat}%2C${lng}`;
});

// Bottom bar: "Tomorrow · 18:00" and a line about where the user stands
const barDate = computed(() =>
	activity.value
		? `${formatDayHeading(activity.value.starts_at, now.value)} · ${isoToZurichLocal(activity.value.starts_at).slice(11)}`
		: "",
);
const barStatus = computed(() => {
	const a = activity.value;
	if (!a) return "";
	if (a.isOwner) return "Your activity";
	if (a.myStatus === "accepted") return "You're in";
	if (a.myStatus === "pending") return "Request sent, waiting for an answer";
	if (a.myStatus === "declined") return "Your request was declined";
	if (a.isOver) return "Has started";
	if (a.full) return "No spots left";
	// Spots and how joining works ("14 spots left · no request needed")
	const room = spots.value.rest.replace(/^./, (c) => c.toUpperCase());
	return `${room} · ${a.requires_approval ? "creator accepts requests" : "no request needed"}`;
});

// The bar opens into a small panel for a request message or to confirm leaving
const panel = ref<"request" | "leave" | null>(null);

// Join, leave and remove share one loading state and error message
const busy = ref(false);
const actionError = ref("");

const run = async (action: () => Promise<unknown>) => {
	busy.value = true;
	actionError.value = "";
	try {
		await action();
		await refresh();
	} catch (error) {
		actionError.value = apiErrorMessage(error);
		// Someone else may have taken the last spot: show the current state
		await refresh();
	} finally {
		busy.value = false;
	}
};

// Optional message for the owner, only shown when a request is needed
const requestMessage = ref("");
const onJoin = () =>
	run(async () => {
		await join(
			slug(),
			activity.value?.requires_approval ? requestMessage.value : undefined,
		);
		requestMessage.value = "";
		panel.value = null;
	});
const onWithdraw = () => run(() => leave(slug()));
const onLeave = () =>
	run(async () => {
		await leave(slug());
		panel.value = null;
	});
const onAccept = (participantId: string) =>
	run(() => acceptRequest(participantId));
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
const onDecline = (participantId: string) =>
	run(async () => {
		await declineRequest(participantId, declineMessage.value);
		decliningId.value = null;
	});
</script>

<template>
	<div>
		<NavHeader back="/categories" />

		<UiAlert v-if="error" type="error" class="mt-4">
			{{ apiErrorMessage(error) }}
		</UiAlert>

		<template v-else-if="activity">
			<!-- Hero, edge to edge up to the top of the screen (-mt-17 undoes the
			     page padding and the header row), behind the fixed header. Gray
			     placeholder, like the photo spot on the cards -->
			<div class="-mx-4 -mt-17 h-72 bg-gray" aria-hidden="true" />

			<!-- Cream panel that overlaps the hero -->
			<div
				class="relative -mx-4 -mt-6 space-y-6 rounded-t-card bg-cream px-4 pt-6"
			>
				<div class="space-y-4">
					<!-- Scrolls sideways, edge to edge (-mx-4 undoes the page padding).
					     py-1 leaves room for the hover shadow, -mt-1 undoes it on top -->
					<ul
						class="-mx-4 -mt-1 flex scrollbar-none gap-2 overflow-x-auto overflow-y-hidden px-4 py-1"
					>
						<li
							v-for="category in activity.categories"
							:key="category.id"
							class="shrink-0"
						>
							<NuxtLink
								:to="`/categories/${category.slug}`"
								class="chip pl-1 hover-lift"
							>
								<CategoryIcon
									:slug="category.slug"
									:icon="category.icon"
									class="size-9"
								/>
								{{ category.name }}
							</NuxtLink>
						</li>
					</ul>

					<div class="space-y-2">
						<h1
							class="font-display text-title font-bold wrap-break-word text-ink"
						>
							{{ activity.name }}
						</h1>

						<p class="text-base whitespace-pre-line">
							{{ activity.description }}
						</p>
					</div>

					<div class="flex items-center gap-2">
						<span class="flex -space-x-2">
							<UiAvatar
								v-for="participant in going.slice(0, 4)"
								:key="participant.id"
								:name="participant.username"
								class="size-8 border-2 border-cream text-sm"
							/>
						</span>
						<p class="text-sm font-bold">{{ spots.count }}</p>
					</div>
				</div>

				<div class="divide-y divide-line rounded-card bg-white px-4">
					<ActivityInfoRow
						icon="lucide:calendar"
						:title="formatActivityDate(activity.starts_at)"
						:detail="formatTimeRange(activity.starts_at, activity.ends_at)"
					>
						<UiTag v-if="activity.isOver" type="dark">Started</UiTag>
					</ActivityInfoRow>
					<ActivityInfoRow
						v-if="routeUrl"
						icon="lucide:map-pin"
						title="Meeting point"
						detail="Pinned on the map"
					>
						<a
							:href="routeUrl"
							target="_blank"
							rel="noopener noreferrer"
							class="grid h-11 shrink-0 place-items-center rounded-full bg-sand px-4 text-sm font-bold text-ink hover-lift"
						>
							Route
						</a>
					</ActivityInfoRow>
				</div>

				<section class="space-y-4">
					<h2 class="font-display text-section font-bold text-ink">Mood</h2>
					<MoodBar
						v-for="mood in MOODS"
						:key="mood.key"
						:label="mood.label"
						:icon="mood.icon"
						:value="activity[mood.key]"
					/>
				</section>

				<!-- Only the owner sees open requests (the API checks this again),
				     until the activity has started -->
				<section
					v-if="activity.isOwner && !activity.isOver && requests.length"
					class="space-y-4"
				>
					<h2 class="font-display text-section font-bold text-ink">Requests</h2>

					<UiAlert v-if="actionError" type="error">{{ actionError }}</UiAlert>

					<ul class="divide-y divide-line rounded-card bg-white px-4">
						<li
							v-for="participant in requests"
							:key="participant.id"
							class="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
						>
							<UiAvatar
								:name="participant.username"
								class="size-10 text-base"
							/>
							<NuxtLink
								:to="`/users/${encodeURIComponent(participant.username)}`"
								class="min-w-0 flex-1 truncate text-base font-bold hover:underline"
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
									variant="primary"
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

				<!-- Only the owner sees this (the API checks this again). A started
				     activity can't be edited anymore (bar), only deleted -->
				<div v-if="activity.isOwner" class="space-y-2">
					<UiButton
						v-if="!confirmingDelete"
						variant="danger"
						class="w-full"
						@click="confirmingDelete = true"
					>
						Delete activity
					</UiButton>
					<div v-else class="space-y-4 rounded-card bg-white p-4">
						<p class="text-base font-bold">
							Delete this activity? This can't be undone.
						</p>
						<UiAlert v-if="deleteError" type="error">{{ deleteError }}</UiAlert>
						<div class="grid grid-cols-2 gap-2">
							<UiButton :disabled="deleting" @click="confirmingDelete = false">
								Cancel
							</UiButton>
							<UiButton
								variant="danger-solid"
								:disabled="deleting"
								@click="onDelete"
							>
								{{ deleting ? "Deleting..." : "Yes, delete" }}
							</UiButton>
						</div>
					</div>
				</div>

				<!-- Keeps the end of the page free above the fixed bar -->
				<div class="h-24" aria-hidden="true" />
			</div>

			<!-- Fixed bar above the bottom nav: date, where the user stands and the
			     main action. Opens into a panel for a request message or to confirm
			     leaving -->
			<div class="fixed inset-x-0 bottom-(--nav-height) z-10 px-4 pb-2">
				<div
					class="space-y-4 rounded-card border border-line bg-white p-4 shadow-lg"
				>
					<UiAlert v-if="!activity.isOwner && actionError" type="error">
						{{ actionError }}
					</UiAlert>
					<template v-if="panel">
						<UiTextarea
							v-if="panel === 'request'"
							v-model="requestMessage"
							label="Message to the creator (optional)"
							rows="3"
							:maxlength="PARTICIPATION_MESSAGE_MAX"
						/>
						<p v-else class="text-base font-bold">
							Leave this activity? If it's full or needs a request, you may not
							get back in.
						</p>
						<div class="grid grid-cols-2 gap-2">
							<UiButton :disabled="busy" @click="panel = null">
								{{ panel === "leave" ? "Stay" : "Cancel" }}
							</UiButton>
							<UiButton
								:variant="panel === 'leave' ? 'danger-solid' : 'primary'"
								:disabled="busy"
								@click="panel === 'leave' ? onLeave() : onJoin()"
							>
								<template v-if="panel === 'leave'">
									{{ busy ? "Leaving..." : "Yes, leave" }}
								</template>
								<template v-else>{{
									busy ? "Sending..." : "Send request"
								}}</template>
							</UiButton>
						</div>
					</template>

					<div v-else class="flex items-center gap-4">
						<div class="min-w-0 flex-1">
							<p class="truncate text-base font-bold text-ink">
								{{ barDate }}
							</p>
							<p class="truncate text-sm text-muted">{{ barStatus }}</p>
						</div>

						<!-- Same pill for every action; secondary ones are outlined -->
						<UiButton
							v-if="!user"
							to="/login"
							variant="primary"
							class="shrink-0"
						>
							Sign in to join
						</UiButton>
						<template v-else-if="activity.isOwner">
							<UiButton
								v-if="!activity.isOver"
								:to="`/activities/${activity.slug}/edit`"
								variant="primary"
								class="shrink-0"
							>
								Edit
							</UiButton>
						</template>
						<UiButton
							v-else-if="activity.myStatus === 'accepted'"
							class="shrink-0"
							@click="panel = 'leave'"
						>
							Leave
						</UiButton>
						<UiButton
							v-else-if="activity.myStatus === 'pending'"
							class="shrink-0"
							:disabled="busy"
							@click="onWithdraw"
						>
							{{ busy ? "Withdrawing..." : "Withdraw" }}
						</UiButton>
						<UiButton
							v-else-if="activity.myStatus !== 'declined'"
							variant="primary"
							class="shrink-0"
							:disabled="busy || activity.isOver || activity.full"
							@click="
								activity.requires_approval ? (panel = 'request') : onJoin()
							"
						>
							<template v-if="activity.isOver">Started</template>
							<template v-else-if="activity.full">Full</template>
							<template v-else-if="activity.requires_approval"
								>Request to join</template
							>
							<template v-else>{{ busy ? "Joining..." : "Join" }}</template>
						</UiButton>
					</div>

					<p
						v-if="
							!panel &&
							activity.myStatus === 'declined' &&
							activity.declineMessage
						"
						class="text-sm whitespace-pre-line"
					>
						{{ activity.declineMessage }}
					</p>
				</div>
			</div>
		</template>
	</div>
</template>
