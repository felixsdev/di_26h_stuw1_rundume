<script setup lang="ts">
// Colored look, bright: cream page (layout prop), a hero photo spot (white
// placeholder, activities have no photos yet), a cream panel over it with
// chips, title, who's going, the actions and a white info card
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

// The actions open into a small panel for a request message or to confirm
// leaving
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
			     page padding and the header row), behind the fixed header. White
			     placeholder, like the photo spot on the cards -->
			<div class="-mx-4 -mt-16 h-72 bg-gray-50" aria-hidden="true" />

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

					<!-- Actions right below the title. Full or started shows in the
					     spots line and the date row, so there's no disabled button -->
					<div class="space-y-2">
						<div v-if="panel" class="space-y-4 rounded-card bg-gray-50 p-4">
							<UiTextarea
								v-if="panel === 'request'"
								v-model="requestMessage"
								label="Message to the creator (optional)"
								rows="3"
								:maxlength="PARTICIPATION_MESSAGE_MAX"
							/>
							<p v-else class="text-base font-semibold">
								Leave this activity? If it's full or needs a request, you may
								not get back in.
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
									<template v-else>
										{{ busy ? "Sending..." : "Send request" }}
									</template>
								</button>
							</div>
						</div>

						<template v-else-if="!user">
							<NuxtLink
								v-if="!activity.isOver && !activity.full"
								to="/login"
								class="flex h-12 w-full cursor-pointer items-center justify-center rounded-full bg-brown px-6 text-base font-bold text-cream hover-lift disabled:cursor-default disabled:opacity-50"
							>
								Sign in to join
							</NuxtLink>
						</template>
						<template v-else-if="activity.isOwner">
							<NuxtLink
								v-if="!activity.isOver"
								:to="`/activities/${activity.slug}/edit`"
								class="flex h-12 w-full cursor-pointer items-center justify-center rounded-full bg-brown px-6 text-base font-bold text-cream hover-lift disabled:cursor-default disabled:opacity-50"
							>
								Edit activity
							</NuxtLink>
						</template>
						<div
							v-else-if="
								activity.myStatus === 'accepted' ||
								activity.myStatus === 'pending'
							"
							class="flex items-center gap-4"
						>
							<p
								class="flex min-w-0 flex-1 items-center gap-2 text-base font-semibold"
							>
								<Icon
									:name="
										activity.myStatus === 'accepted'
											? 'lucide:circle-check'
											: 'lucide:clock'
									"
									class="size-5 shrink-0"
								/>
								{{
									activity.myStatus === "accepted"
										? "You're in"
										: "Request sent"
								}}
							</p>
							<button
								v-if="activity.myStatus === 'accepted'"
								type="button"
								class="h-12 shrink-0 cursor-pointer rounded-full border border-brown/15 bg-gray-50 px-6 text-base font-bold hover-lift disabled:cursor-default disabled:opacity-50"
								:disabled="busy"
								@click="panel = 'leave'"
							>
								Leave
							</button>
							<button
								v-else
								type="button"
								class="h-12 shrink-0 cursor-pointer rounded-full border border-brown/15 bg-gray-50 px-6 text-base font-bold hover-lift disabled:cursor-default disabled:opacity-50"
								:disabled="busy"
								@click="onWithdraw"
							>
								{{ busy ? "Withdrawing..." : "Withdraw" }}
							</button>
						</div>
						<div
							v-else-if="activity.myStatus === 'declined'"
							class="space-y-1 rounded-card bg-gray-50 p-4"
						>
							<p class="text-base font-semibold">Your request was declined</p>
							<p
								v-if="activity.declineMessage"
								class="text-sm whitespace-pre-line text-gray-500"
							>
								{{ activity.declineMessage }}
							</p>
						</div>
						<button
							v-else-if="!activity.isOver && !activity.full"
							type="button"
							class="flex h-12 w-full cursor-pointer items-center justify-center rounded-full bg-brown px-6 text-base font-bold text-cream hover-lift disabled:cursor-default disabled:opacity-50"
							:disabled="busy"
							@click="
								activity.requires_approval ? (panel = 'request') : onJoin()
							"
						>
							<template v-if="activity.requires_approval"
								>Request to join</template
							>
							<template v-else>{{ busy ? "Joining..." : "Join" }}</template>
						</button>

						<UiAlert v-if="!activity.isOwner && actionError" type="error">
							{{ actionError }}
						</UiAlert>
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
						:icon="
							activity.requires_approval
								? 'lucide:user-check'
								: 'lucide:door-open'
						"
						:title="
							activity.requires_approval ? 'Request needed' : 'Join right away'
						"
						:detail="
							activity.requires_approval
								? 'The creator accepts each request'
								: 'No request needed'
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

					<UiAlert v-if="activity.isOwner && actionError" type="error">
						{{ actionError }}
					</UiAlert>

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
			</div>
		</template>
	</div>
</template>
