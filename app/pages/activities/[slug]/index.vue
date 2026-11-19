<script setup lang="ts">
const route = useRoute();

// [slug] matches a single route segment, so it is always a string
const slug = () => route.params.slug as string;

// Pass a getter, so the data is refetched when the slug changes
const { activity, error, refresh } = await useActivity(slug);
const { deleteActivity } = useActivityActions();
const { join, leave, removeParticipant, acceptRequest, declineRequest } =
	useParticipationActions();
const { user } = useAuth();

// A missing activity gets the real 404 page (error.vue), like an unknown URL
if (error.value?.status === 404) {
	throw createError({
		status: 404,
		statusText: "Activity not found",
		fatal: true,
	});
}

// Getter so the title updates once the data has loaded
useHead({
	title: () => activity.value?.name,
});

const onDelete = async () => {
	await deleteActivity(slug());
	// Replace, so Back doesn't return to the deleted activity
	return navigateTo("/calendar", { replace: true });
};

// "3 / 10 joined" with a limit, "3 joined" without
const spots = computed(() => {
	if (!activity.value) return "";
	const { participantCount, max_participants } = activity.value;
	return max_participants === null
		? `${participantCount} joined`
		: `${participantCount} / ${max_participants} joined`;
});

const full = computed(
	() =>
		!!activity.value &&
		activity.value.max_participants !== null &&
		activity.value.participantCount >= activity.value.max_participants,
);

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
	});
const onWithdraw = () => run(() => leave(slug()));
// UiConfirmButton shows its own error, so this one throws instead
const onLeave = async () => {
	await leave(slug());
	await refresh();
};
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
	<div class="space-y-4">
		<NavHeader :title="activity?.name" back="/categories" />

		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>

		<!-- Sections are further apart than a subtitle is from its content -->
		<div v-else-if="activity" class="space-y-8">
			<section class="space-y-4">
				<div class="flex flex-wrap items-center gap-2">
					<span class="text-base">
						{{ formatActivityTime(activity.starts_at, activity.ends_at) }}
					</span>
					<UiTag v-if="activity.isOver" type="dark">Over</UiTag>
				</div>
				<p class="text-base whitespace-pre-line">{{ activity.description }}</p>
				<MoodScale
					readonly
					:model-value="activity.mood_energy"
					label="Energy"
				/>
				<MoodScale
					readonly
					:model-value="activity.mood_social"
					label="Social"
				/>
				<MoodScale
					readonly
					:model-value="activity.mood_adventure"
					label="Adventure"
				/>
			</section>

			<section v-if="activity.categories.length" class="space-y-4">
				<h2 class="text-lg font-semibold">Categories</h2>
				<ul class="space-y-2">
					<li v-for="category in activity.categories" :key="category.id">
						<CategoryCard
							:name="category.name"
							:slug="category.slug"
							:icon="category.icon"
						/>
					</li>
				</ul>
			</section>

			<section class="space-y-4">
				<h2 class="text-lg font-semibold">Participants</h2>
				<div class="flex flex-wrap items-center gap-2">
					<span class="text-sm text-gray-500">{{ spots }}</span>
					<UiTag v-if="full" type="dark">Full</UiTag>
					<UiTag v-if="activity.requires_approval">Request needed</UiTag>
				</div>

				<UiAlert v-if="actionError" type="error">{{ actionError }}</UiAlert>

				<!-- Everybody sees who takes part. Only the owner sees open requests
				     and the buttons (the API checks ownership again) -->
				<ul class="space-y-2">
					<li
						v-for="participant in activity.participants"
						:key="participant.id"
						class="flex flex-wrap items-center justify-between gap-2 border border-gray-200 p-4"
					>
						<span class="flex min-w-0 items-center gap-2">
							<!-- Profiles are only for logged-in users, so only they get a
							     link. Their own row leads to their own profile page -->
							<NuxtLink
								v-if="user"
								:to="
									participant.isMe
										? '/profile'
										: `/users/${encodeURIComponent(participant.username)}`
								"
								class="truncate text-base underline"
							>
								{{ participant.username }}
							</NuxtLink>
							<span v-else class="truncate text-base">
								{{ participant.username }}
							</span>
							<!-- Everyone sees their own row as "You", the creator's as "Creator" -->
							<UiTag v-if="participant.isMe">You</UiTag>
							<UiTag v-else-if="participant.status === 'owner'">
								Creator
							</UiTag>
							<UiTag
								v-else-if="participant.status === 'pending'"
								type="warning"
							>
								Requested
							</UiTag>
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
								<span v-if="decliningId !== participant.id" class="flex gap-2">
									<UiButton
										color="red"
										:disabled="busy"
										@click="startDecline(participant.id)"
									>
										Decline
									</UiButton>
									<UiButton
										color="green"
										:disabled="busy || full"
										@click="onAccept(participant.id)"
									>
										Accept
									</UiButton>
								</span>
								<div v-if="participant.message" class="w-full space-y-1">
									<p class="text-sm text-gray-500">Message:</p>
									<p class="text-base whitespace-pre-line">
										{{ participant.message }}
									</p>
								</div>
								<div
									v-if="decliningId === participant.id"
									class="w-full space-y-4"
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
											color="red"
											:disabled="busy"
											@click="onDecline(participant.id)"
										>
											{{ busy ? "Declining..." : "Decline request" }}
										</UiButton>
									</div>
								</div>
							</template>
							<UiButton
								v-else
								color="red"
								:disabled="busy"
								@click="onRemove(participant.id)"
							>
								Remove
							</UiButton>
						</template>
					</li>
				</ul>

				<!-- Logged in, not the owner: join, request, withdraw or leave -->
				<template v-if="user && !activity.isOwner">
					<template v-if="activity.myStatus === 'accepted'">
						<UiAlert type="success">You joined this activity</UiAlert>
						<UiConfirmButton
							label="Leave activity"
							question="Leave this activity? If it's full or needs a request, you may not get back in."
							cancel-label="Stay"
							confirm-label="Yes, leave"
							loading-label="Leaving..."
							:action="onLeave"
						/>
					</template>
					<template v-else-if="activity.myStatus === 'pending'">
						<UiAlert type="warning">
							Request sent, waiting for the owner to answer
						</UiAlert>
						<UiButton class="w-full" :disabled="busy" @click="onWithdraw">
							{{ busy ? "Withdrawing..." : "Withdraw request" }}
						</UiButton>
					</template>
					<UiAlert v-else-if="activity.myStatus === 'declined'" type="error">
						Your request to join was declined
						<template v-if="activity.declineMessage">
							<span class="mt-2 block font-semibold">Message:</span>
							<span class="block whitespace-pre-line">
								{{ activity.declineMessage }}
							</span>
						</template>
					</UiAlert>
					<UiButton v-else-if="activity.isOver" class="w-full" disabled>
						Activity has started
					</UiButton>
					<UiButton v-else-if="full" class="w-full" disabled>
						Activity is full
					</UiButton>
					<template v-else>
						<UiTextarea
							v-if="activity.requires_approval"
							v-model="requestMessage"
							label="Message to the creator (optional)"
							rows="3"
							:maxlength="PARTICIPATION_MESSAGE_MAX"
						/>
						<UiButton
							color="green"
							class="w-full"
							:disabled="busy"
							@click="onJoin"
						>
							<template v-if="busy">
								{{ activity.requires_approval ? "Sending..." : "Joining..." }}
							</template>
							<template v-else>
								{{ activity.requires_approval ? "Request to join" : "Join" }}
							</template>
						</UiButton>
					</template>
				</template>
			</section>

			<!-- Only the owner sees these (the API checks this again). A started
			     activity can't be edited anymore, only deleted -->
			<div v-if="activity.isOwner" class="space-y-4">
				<UiButton
					v-if="!activity.isOver"
					color="orange"
					:to="`/activities/${activity.slug}/edit`"
					class="w-full"
				>
					Edit activity
				</UiButton>
				<UiConfirmButton
					label="Delete activity"
					question="Delete this activity? This can't be undone."
					cancel-label="Cancel"
					confirm-label="Yes, delete activity"
					loading-label="Deleting..."
					:action="onDelete"
				/>
			</div>
		</div>
	</div>
</template>
