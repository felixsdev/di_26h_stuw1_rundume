<script setup lang="ts">
// Preview of a tapped pin on the Discover map: one paper card with the cover,
// tags (room left, status) and title on top (not a link), two lines
// of the description, date and place as an icon list and two
// buttons with a nav: icon: "All details" and the action
// (Join / Request to join, Chat once in, Sign in to join when logged out).
// The place name is looked up in the browser like ActivityMeetingPoint.
// Usage: <ActivityPreview :activity="point" />
// Dates in the app's language
const { formatActivityTime } = useDates();
const props = defineProps<{ activity: ActivityMapPoint }>();

const { user } = useAuth();
const { join } = useParticipationActions();

const { placeAt } = usePlaceSearch({ addresses: true });
const { data: place } = useAsyncData(
	() => `place-${props.activity.lng},${props.activity.lat}`,
	() => placeAt(props.activity).catch(() => null),
	{ server: false, lazy: true },
);

// Join right away from the card. A request goes without a message (that is
// only on the activity page). Then the map data reloads, so the status tag
// and the button follow. The activity page's data may be preloaded already
// (hovering "All details"), so it is dropped and that page loads fresh
const busy = ref(false);
const error = ref("");
const onJoin = async () => {
	busy.value = true;
	error.value = "";
	try {
		await join(props.activity.slug);
		forgetActivity(props.activity.slug);
		await refreshNuxtData("activity-map");
	} catch (caught) {
		error.value = apiErrorMessage(caught);
	} finally {
		busy.value = false;
	}
};
// Another pin: the old error doesn't belong to it
watch(
	() => props.activity.id,
	() => (error.value = ""),
);

// Room left and status as tags, like ActivityCard
const tags = computed(() =>
	[roomTag(props.activity), statusTag(props.activity.status)].filter(
		(tag) => tag !== null,
	),
);

// Who can join: not yet related, room left, not started
const canJoin = computed(
	() =>
		!props.activity.status && !props.activity.full && !props.activity.isOver,
);
</script>

<template>
	<div class="space-y-4 rounded-card bg-paper p-4 shadow-lg">
		<div class="flex items-center gap-4">
			<ActivityCover
				:photo="activity.photo"
				:icon="activity.icon"
				class="size-16 rounded-small"
			/>
			<div class="min-w-0 flex-1 space-y-1">
				<div v-if="tags.length" class="flex gap-1 overflow-hidden">
					<UiTag v-for="tag in tags" :key="tag.label" :type="tag.type">
						{{
							tag.count === undefined ? $t(tag.label) : $t(tag.label, tag.count)
						}}
					</UiTag>
				</div>
				<h2 class="line-clamp-2 type-section text-ink">
					{{ activity.name }}
				</h2>
			</div>
		</div>
		<p v-if="activity.description" class="line-clamp-2 text-base text-ink">
			{{ activity.description }}
		</p>
		<ul class="space-y-2 text-sm text-ink">
			<li class="flex items-center gap-2">
				<Icon name="nav:calendar" class="size-5 shrink-0" aria-hidden="true" />
				<span class="truncate">
					{{ formatActivityTime(activity.starts_at, activity.ends_at) }}
				</span>
			</li>
			<li class="flex items-center gap-2">
				<Icon name="nav:map-pin" class="size-5 shrink-0" aria-hidden="true" />
				<span class="truncate">{{
					place?.name ?? $t("activity.location.pinned")
				}}</span>
			</li>
		</ul>
		<UiAlert v-if="error" type="error">{{ error }}</UiAlert>
		<div class="flex gap-2">
			<UiButton :to="`/activities/${activity.slug}`" on-paper class="flex-1">
				<Icon name="nav:info" class="size-5" aria-hidden="true" />
				{{ $t("activity.preview.allDetails") }}
			</UiButton>
			<UiButton
				v-if="!user && !activity.isOver"
				to="/login"
				variant="primary"
				class="flex-1"
			>
				<Icon name="nav:log-in" class="size-5" aria-hidden="true" />
				{{ $t("activity.signInToJoin") }}
			</UiButton>
			<UiButton
				v-else-if="
					activity.status === 'owner' || activity.status === 'accepted'
				"
				:to="`/chats/${activity.slug}`"
				variant="primary"
				class="flex-1"
			>
				<Icon name="nav:chats" class="size-5" aria-hidden="true" />
				{{ $t("common.chat") }}
			</UiButton>
			<UiButton
				v-else-if="activity.status === 'pending'"
				disabled
				class="flex-1"
			>
				<Icon name="nav:send" class="size-5" aria-hidden="true" />
				{{ $t("activity.requested") }}
			</UiButton>
			<UiButton
				v-else-if="canJoin"
				variant="primary"
				:disabled="busy"
				class="flex-1"
				@click="onJoin"
			>
				<!-- Request: send, Join: + -->
				<Icon
					:name="activity.requires_approval ? 'nav:send' : 'nav:create'"
					class="size-5"
					aria-hidden="true"
				/>
				<template v-if="busy">
					{{
						activity.requires_approval
							? $t("common.sending")
							: $t("activity.joining")
					}}
				</template>
				<template v-else-if="activity.requires_approval">
					{{ $t("activity.requestToJoin") }}
				</template>
				<template v-else>{{ $t("activity.join") }}</template>
			</UiButton>
		</div>
	</div>
</template>
