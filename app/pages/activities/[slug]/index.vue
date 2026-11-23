<script setup lang="ts">
// Colored look, bright: cream page (layout prop), a colored hero (no photos
// yet: the first category's blob color and icon), a cream panel over it with
// chips, title, who's going and a white info card, and a bar above the bottom
// nav with the date and the main action
definePageMeta({
	layout: { name: "default", props: { background: "cream" } },
});

const route = useRoute();

// [slug] matches a single route segment, so it is always a string
const slug = () => route.params.slug as string;

// Pass a getter, so the data is refetched when the slug changes
const { activity, error, refresh } = await useActivity(slug);
const { deleteActivity } = useActivityActions();
const { join, leave, removeParticipant, acceptRequest, declineRequest } =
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

// Hero color: the blob of the first category (categoryBlob.ts)
const hero = computed(() => {
	const first = activity.value?.categories[0];
	return { blob: categoryBlob(first?.slug ?? ""), icon: first?.icon };
});

// Who is in (creator included), without open requests
const going = computed(
	() =>
		activity.value?.participants.filter(
			(participant) => participant.status !== "pending",
		) ?? [],
);

// "4 of 8 joined" + "4 spots left", or "3 joined" + "open to all"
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
	return a.max_participants === null
		? "Open to all"
		: spots.value.rest.replace(/^./, (c) => c.toUpperCase());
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
const onRemove = (participantId: string) =>
	run(() => removeParticipant(slug(), participantId));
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
			<!-- Hero, edge to edge up to the top of the screen (-mt-16 undoes the
			     page padding and the header row), behind the fixed header -->
			<div
				class="relative -mx-4 -mt-16 grid h-72 place-items-center overflow-hidden"
				:class="hero.blob.color"
				aria-hidden="true"
			>
				<div class="absolute inset-0 bg-current" />
				<Icon
					:name="`dot:${hero.blob.shape}`"
					class="absolute size-80 rotate-12 text-gray-50/30"
				/>
				<Icon
					v-if="hero.icon"
					:name="`category:${hero.icon}`"
					class="relative mt-8 size-40 -rotate-6 text-brown"
				/>
			</div>

			<!-- Cream panel that overlaps the hero -->
			<div
				class="relative -mx-4 -mt-6 space-y-6 rounded-t-card bg-cream px-4 pt-6"
			>
				<div class="space-y-4">
					<!-- Scrolls sideways, edge to edge (-mx-4 undoes the page padding) -->
					<ul class="-mx-4 flex scrollbar-none gap-2 overflow-x-auto px-4">
						<li
							v-for="category in activity.categories"
							:key="category.id"
							class="shrink-0"
						>
							<NuxtLink
								:to="`/categories/${category.slug}`"
								class="flex h-10 items-center gap-2 rounded-full border border-brown/15 bg-gray-50 pr-4 pl-1 text-sm font-semibold whitespace-nowrap hover-lift"
							>
								<CategoryIcon
									:slug="category.slug"
									:icon="category.icon"
									class="size-8"
								/>
								{{ category.name }}
							</NuxtLink>
						</li>
					</ul>

					<h1
						class="font-display text-4xl leading-tight font-bold wrap-break-word"
					>
						{{ activity.name }}
					</h1>

					<div class="flex items-center gap-2">
						<span class="flex -space-x-2">
							<UiAvatar
								v-for="participant in going.slice(0, 4)"
								:key="participant.id"
								:name="participant.username"
								class="size-8 border-2 border-cream text-sm"
							/>
						</span>
						<p class="text-sm">
							<span class="font-bold">{{ spots.count }}</span>
							<span class="text-brown/70"> · {{ spots.rest }}</span>
						</p>
					</div>
				</div>

				<div class="divide-y divide-brown/10 rounded-card bg-gray-50 px-4">
					<ActivityInfoRow
						icon="lucide:calendar"
						:title="formatActivityDate(activity.starts_at)"
						:detail="formatTimeRange(activity.starts_at, activity.ends_at)"
					>
						<span
							v-if="activity.isOver"
							class="shrink-0 rounded-full bg-brown px-4 py-2 text-sm font-semibold text-cream"
						>
							Started
						</span>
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
							class="shrink-0 rounded-full bg-cream px-4 py-2 text-sm font-semibold hover-lift"
						>
							Route
						</a>
					</ActivityInfoRow>
					<ActivityInfoRow
						icon="lucide:users"
						:title="
							activity.max_participants === null
								? 'Open to all'
								: `${activity.max_participants} spots`
						"
						:detail="
							activity.requires_approval
								? 'The creator accepts each request'
								: 'Join right away, no request needed'
						"
					/>
					<ActivityInfoRow icon="lucide:gauge" title="Mood">
						<template #detail>
							<span class="flex flex-wrap gap-x-4">
								<span
									v-for="mood in MOODS"
									:key="mood.key"
									class="flex items-center gap-1"
								>
									{{ mood.label }}
									<span
										class="flex gap-0.5"
										role="img"
										:aria-label="`${activity[mood.key]} of ${MOOD_MAX}`"
									>
										<span
											v-for="step in MOOD_STEPS"
											:key="step"
											class="size-1.5 rounded-full"
											:class="
												step <= activity[mood.key] ? 'bg-brown' : 'bg-brown/20'
											"
										/>
									</span>
								</span>
							</span>
						</template>
					</ActivityInfoRow>
				</div>

				<section class="space-y-2">
					<h2 class="text-xl font-bold">About</h2>
					<p class="text-base whitespace-pre-line">
						{{ activity.description }}
					</p>
				</section>

				<section class="space-y-2">
					<h2 class="text-xl font-bold">Who's going</h2>

					<UiAlert v-if="actionError && !panel" type="error">{{
						actionError
					}}</UiAlert>

					<!-- Everybody sees who takes part. Only the owner sees open requests
					     and the buttons (the API checks ownership again) -->
					<ul class="divide-y divide-brown/10 rounded-card bg-gray-50 px-4">
						<li
							v-for="participant in activity.participants"
							:key="participant.id"
							class="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
						>
							<UiAvatar
								:name="participant.username"
								class="size-10 text-base"
							/>
							<span class="flex min-w-0 flex-1 items-center gap-2">
								<!-- Profiles are only for logged-in users, so only they get a
								     link. Their own row leads to their own profile page -->
								<NuxtLink
									v-if="user"
									:to="
										participant.isMe
											? '/profile'
											: `/users/${encodeURIComponent(participant.username)}`
									"
									class="truncate text-base font-semibold hover:underline"
								>
									{{ participant.username }}
								</NuxtLink>
								<span v-else class="truncate text-base font-semibold">
									{{ participant.username }}
								</span>
								<!-- Everyone sees their own row as "You", the creator's as "Creator" -->
								<span
									v-if="participant.isMe || participant.status !== 'accepted'"
									class="shrink-0 rounded-full bg-cream px-2 py-0.5 text-xs font-semibold"
								>
									{{
										participant.isMe
											? "You"
											: participant.status === "owner"
												? "Creator"
												: "Requested"
									}}
								</span>
							</span>
							<!-- Once it has started, the participants are fixed -->
							<template
								v-if="
									activity.isOwner &&
									!activity.isOver &&
									participant.status !== 'owner'
								"
							>
								<template v-if="participant.status === 'pending'">
									<span
										v-if="decliningId !== participant.id"
										class="flex gap-2"
									>
										<button
											type="button"
											class="cursor-pointer rounded-full border border-brown/15 px-4 py-2 text-sm font-semibold text-red-700 hover-lift disabled:cursor-default disabled:opacity-50"
											:disabled="busy"
											@click="startDecline(participant.id)"
										>
											Decline
										</button>
										<button
											type="button"
											class="cursor-pointer rounded-full bg-brown px-4 py-2 text-sm font-semibold text-cream hover-lift disabled:cursor-default disabled:opacity-50"
											:disabled="busy || activity.full"
											@click="onAccept(participant.id)"
										>
											Accept
										</button>
									</span>
									<div
										v-if="participant.message"
										class="w-full rounded-card bg-cream p-4"
									>
										<p class="text-sm text-brown/70">Message</p>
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
											<button
												type="button"
												class="cursor-pointer rounded-full border border-brown/15 px-4 py-3 text-sm font-semibold hover-lift disabled:cursor-default disabled:opacity-50"
												:disabled="busy"
												@click="cancelDecline"
											>
												Cancel
											</button>
											<button
												type="button"
												class="cursor-pointer rounded-full bg-red-700 px-4 py-3 text-sm font-semibold text-gray-50 hover-lift disabled:cursor-default disabled:opacity-50"
												:disabled="busy"
												@click="onDecline(participant.id)"
											>
												{{ busy ? "Declining..." : "Decline request" }}
											</button>
										</div>
									</div>
								</template>
								<button
									v-else
									type="button"
									class="cursor-pointer rounded-full border border-brown/15 px-4 py-2 text-sm font-semibold text-red-700 hover-lift disabled:cursor-default disabled:opacity-50"
									:disabled="busy"
									@click="onRemove(participant.id)"
								>
									Remove
								</button>
							</template>
						</li>
					</ul>
				</section>

				<!-- Only the owner sees this (the API checks this again). A started
				     activity can't be edited anymore (bar), only deleted -->
				<div v-if="activity.isOwner" class="space-y-2">
					<button
						v-if="!confirmingDelete"
						type="button"
						class="flex w-full cursor-pointer items-center justify-center rounded-full border border-brown/15 bg-gray-50 p-4 text-sm font-semibold text-red-700 hover-lift"
						@click="confirmingDelete = true"
					>
						Delete activity
					</button>
					<div v-else class="space-y-4 rounded-card bg-gray-50 p-4">
						<p class="text-base font-semibold">
							Delete this activity? This can't be undone.
						</p>
						<UiAlert v-if="deleteError" type="error">{{ deleteError }}</UiAlert>
						<div class="grid grid-cols-2 gap-2">
							<button
								type="button"
								class="cursor-pointer rounded-full border border-brown/15 px-4 py-3 text-sm font-semibold hover-lift disabled:cursor-default disabled:opacity-50"
								:disabled="deleting"
								@click="confirmingDelete = false"
							>
								Cancel
							</button>
							<button
								type="button"
								class="cursor-pointer rounded-full bg-red-700 px-4 py-3 text-sm font-semibold text-gray-50 hover-lift disabled:cursor-default disabled:opacity-50"
								:disabled="deleting"
								@click="onDelete"
							>
								{{ deleting ? "Deleting..." : "Yes, delete" }}
							</button>
						</div>
					</div>
				</div>

				<!-- Keeps the end of the page free above the fixed bar -->
				<div class="h-24" aria-hidden="true" />
			</div>

			<!-- Fixed bar above the bottom nav: date, where the user stands and the
			     main action. Opens into a panel for a request message or to confirm
			     leaving -->
			<div class="fixed inset-x-0 bottom-(--nav-height) z-10 px-4">
				<div
					class="space-y-4 rounded-card border border-brown/10 bg-gray-50 p-4 text-brown shadow-lg"
				>
					<template v-if="panel">
						<UiAlert v-if="actionError" type="error">{{ actionError }}</UiAlert>
						<UiTextarea
							v-if="panel === 'request'"
							v-model="requestMessage"
							label="Message to the creator (optional)"
							rows="3"
							:maxlength="PARTICIPATION_MESSAGE_MAX"
						/>
						<p v-else class="text-base font-semibold">
							Leave this activity? If it's full or needs a request, you may not
							get back in.
						</p>
						<div class="grid grid-cols-2 gap-2">
							<button
								type="button"
								class="h-12 cursor-pointer rounded-full border border-brown/15 px-4 text-base font-bold hover-lift disabled:cursor-default disabled:opacity-50"
								:disabled="busy"
								@click="panel = null"
							>
								{{ panel === "leave" ? "Stay" : "Cancel" }}
							</button>
							<button
								type="button"
								class="h-12 cursor-pointer rounded-full px-4 text-base font-bold hover-lift disabled:cursor-default disabled:opacity-50"
								:class="
									panel === 'leave'
										? 'bg-red-700 text-gray-50'
										: 'bg-brown text-cream'
								"
								:disabled="busy"
								@click="panel === 'leave' ? onLeave() : onJoin()"
							>
								<template v-if="panel === 'leave'">
									{{ busy ? "Leaving..." : "Yes, leave" }}
								</template>
								<template v-else>{{
									busy ? "Sending..." : "Send request"
								}}</template>
							</button>
						</div>
					</template>

					<div v-else class="flex items-center gap-4">
						<div class="min-w-0 flex-1">
							<p class="truncate text-base font-bold">{{ barDate }}</p>
							<p class="truncate text-sm text-gray-500">{{ barStatus }}</p>
						</div>

						<!-- Same pill for every action; secondary ones are outlined -->
						<template v-if="!user">
							<NuxtLink
								to="/login"
								class="grid h-12 shrink-0 place-items-center rounded-full bg-brown px-6 text-base font-bold text-cream hover-lift"
							>
								Sign in to join
							</NuxtLink>
						</template>
						<template v-else-if="activity.isOwner">
							<NuxtLink
								v-if="!activity.isOver"
								:to="`/activities/${activity.slug}/edit`"
								class="grid h-12 shrink-0 place-items-center rounded-full bg-brown px-6 text-base font-bold text-cream hover-lift"
							>
								Edit
							</NuxtLink>
						</template>
						<button
							v-else-if="activity.myStatus === 'accepted'"
							type="button"
							class="h-12 shrink-0 cursor-pointer rounded-full border border-brown/15 px-6 text-base font-bold hover-lift"
							@click="panel = 'leave'"
						>
							Leave
						</button>
						<button
							v-else-if="activity.myStatus === 'pending'"
							type="button"
							class="h-12 shrink-0 cursor-pointer rounded-full border border-brown/15 px-6 text-base font-bold hover-lift disabled:cursor-default disabled:opacity-50"
							:disabled="busy"
							@click="onWithdraw"
						>
							{{ busy ? "Withdrawing..." : "Withdraw" }}
						</button>
						<template v-else-if="activity.myStatus !== 'declined'">
							<button
								type="button"
								class="h-12 shrink-0 cursor-pointer rounded-full bg-brown px-6 text-base font-bold text-cream hover-lift disabled:cursor-default disabled:bg-brown/20 disabled:text-brown/60"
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
							</button>
						</template>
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
