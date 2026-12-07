<script setup lang="ts">
// Create and edit form of an activity. The page passes `save`, which sends the
// values and the photo change and navigates on; anything it throws is shown
// under the form. initialPhoto: URL of the saved photo (edit).
// The cover is required: a photo or an icon (on its pastel color). With an
// icon the photo change stays undefined, the API removes a saved photo.
// Default slot: extra content at the end of the page, above the action bar
// (edit: Delete).
// group: the group it is posted in (new: preset from ?group=, edit: its
// group).
// "Who can join" is one list: Anyone, After request, or Group (when the user
// is in a group). Group opens which group (chips) and whether only its
// members or everyone sees it and can join. All of it can change when
// editing; making it members-only warns that who isn't in the group is
// removed (the API does that)
// initial (edit): lat and lng may be null, an older activity can have no
// location yet. It must get one before saving
const props = defineProps<{
	initial?: Omit<ActivityInput, "lat" | "lng"> &
		Pick<FilterableActivity, "lat" | "lng">;
	group?: { slug: string; name: string } | null;
	initialPhoto?: string | null;
	submitLabel: string;
	loadingLabel: string;
	save: (values: ActivityInput, photo: PhotoChange) => Promise<unknown>;
}>();

const photo = ref<PhotoChange>();
const icon = ref<string | null>(props.initial?.icon ?? null);
// Which cover the form shows and saves. A new activity starts without one
const cover = ref<"photo" | "icon" | null>(
	icon.value ? "icon" : props.initialPhoto ? "photo" : null,
);
const name = ref(props.initial?.name ?? "");
const description = ref(props.initial?.description ?? "");
const categoryIds = ref<string[]>(props.initial?.categoryIds ?? []);

// Participants: a number of spots (null = all, no limit), and whether the
// owner accepts each request
const maxParticipants = ref<number | null>(
	props.initial?.max_participants ?? null,
);
// Who can join (JoinMode): right away, after a request, or a group
// activity (joined right away)
type JoinMode = "anyone" | "request" | "group";
const joinMode = ref<JoinMode>(
	props.group
		? "group"
		: props.initial?.requires_approval
			? "request"
			: "anyone",
);
// Group activity: only its members see it and join (true), or everyone
// (false). New ones start members-only
const membersOnly = ref(props.initial?.membersOnly ?? true);

const { groups: myGroups } = await useMyGroups();
const groupSlug = ref<string | null>(props.group?.slug ?? null);
// The group it goes in: picked (its name from the list, or the given one
// while the list loads)
const chosenGroup = computed(() => {
	if (!groupSlug.value) return null;
	const found = myGroups.value?.find((g) => g.slug === groupSlug.value);
	return found
		? { slug: found.slug, name: found.name }
		: props.group?.slug === groupSlug.value
			? props.group
			: null;
});
// Switching to Group picks the first group, so one is always chosen
watch(joinMode, (mode) => {
	if (mode === "group" && !groupSlug.value)
		groupSlug.value = myGroups.value?.[0]?.slug ?? null;
});

// Edit: this change removes people. Members-only after saving, and before
// it wasn't (or in another group): who joined but isn't in the group goes
const removesOutsiders = computed(
	() =>
		!!props.initial &&
		joinMode.value === "group" &&
		membersOnly.value &&
		!(props.initial.membersOnly && props.group?.slug === groupSlug.value),
);

const { t } = useI18n();

// Who sees a group activity: the chips (title: a translation key)
const VISIBILITY = [
	{
		value: true,
		icon: "nav:lock",
		title: "activity.form.onlyMembers",
	},
	{
		value: false,
		icon: "nav:globe",
		title: "activity.form.groupAndEveryone",
	},
];

const joinOptions = computed(() => {
	const anyone = {
		value: "anyone" as const,
		icon: "nav:globe",
		title: t("activity.form.anyone"),
		description: t("activity.form.anyoneDescription"),
	};
	const request = {
		value: "request" as const,
		icon: "nav:user-check",
		title: t("activity.form.afterRequest"),
		description: t("activity.form.afterRequestDescription"),
	};
	const group = {
		value: "group" as const,
		icon: "nav:chats",
		title: t("activity.form.group"),
		description: t("activity.form.groupDescription"),
	};
	return myGroups.value?.length || props.group
		? [anyone, request, group]
		: [anyone, request];
});

// When: start and an optional end, each a day and a time, as wall time in
// ACTIVITY_TIMEZONE: "YYYY-MM-DDTHH:mm" (like datetime-local), what the API
// gets. The end may be days later. "" = not set. Like a calendar app: a new
// activity starts at the next full hour, an added end is an hour after the
// start, and moving the start moves the end along (the length stays)
const startsAt = ref(props.initial?.starts_at?.slice(0, 16) ?? "");
const endsAt = ref(props.initial?.ends_at?.slice(0, 16) ?? "");
const hasEnd = computed(() => endsAt.value !== "");
const endBeforeStart = computed(
	() => hasEnd.value && !!startsAt.value && endsAt.value <= startsAt.value,
);
watch(startsAt, (next, previous) => {
	if (next && previous && endsAt.value)
		endsAt.value = addMinutes(endsAt.value, minutesBetween(previous, next));
});
// Which picker in the When card is open ("start-date", "end-time", …)
const whenOpen = ref<string | null>(null);
const addEnd = () => {
	if (!startsAt.value) return;
	endsAt.value = addMinutes(startsAt.value, 60);
	whenOpen.value = "end-time";
};
const removeEnd = () => {
	endsAt.value = "";
	if (whenOpen.value?.startsWith("end")) whenOpen.value = null;
};

// Today, for the calendar's first day. Set after mounting, so the
// server-rendered page doesn't differ from the browser's (the clock moves
// on in between); a new activity gets its start then too
const today = ref<string>();
const startNextHour = () => {
	const now = isoToZurichLocal(new Date().toISOString());
	startsAt.value = addMinutes(`${now.slice(0, 13)}:00`, 60);
};
onMounted(() => {
	today.value = isoToZurichLocal(new Date().toISOString()).slice(0, 10);
	if (!startsAt.value) startNextHour();
});

// Where: required, set in the location popup (search or map). null = not set yet
const location = ref<MapPoint | null>(
	props.initial?.lat != null && props.initial?.lng != null
		? { lat: props.initial.lat, lng: props.initial.lng }
		: null,
);

// Moods: one level each, set with the same sliders as the Discover filter
const moods = ref(
	Object.fromEntries(
		MOODS.map(({ key }) => [key, props.initial?.[key] ?? MOOD_DEFAULT]),
	) as MoodFilter,
);

// Saving; error also takes the checks' messages below
const { run, pending, error } = useAction();

const onSubmit = async () => {
	// A new photo picked, or the saved one kept (null = removed)
	const hasPhoto =
		!!photo.value || (photo.value === undefined && !!props.initialPhoto);
	if (
		(cover.value === "photo" && !hasPhoto) ||
		(cover.value === "icon" && !icon.value) ||
		!cover.value
	) {
		error.value = t("activity.form.errors.cover");
		return;
	}
	// Checked here for a quick message, the API checks it again
	if (categoryIds.value.length < ACTIVITY_CATEGORIES_MIN) {
		error.value = t("activity.form.errors.category");
		return;
	}
	// The name input validates this with its pattern attribute, which textareas don't support
	if (EMOJI_PATTERN.test(description.value)) {
		error.value = t("activity.form.errors.descriptionEmoji");
		return;
	}
	// The stepper keeps it in range, the API checks it again
	const max = maxParticipants.value;
	// Checked here for a quick message, the API checks it again
	const start = zurichLocalToIso(startsAt.value);
	const end = hasEnd.value ? zurichLocalToIso(endsAt.value) : null;
	if (!start || (hasEnd.value && !end)) {
		error.value = !startsAt.value
			? t("activity.form.errors.start")
			: t("activity.form.errors.time");
		return;
	}
	// Kept as a constant: the check doesn't narrow the ref inside run()
	const point = location.value;
	if (!point) {
		error.value = t("activity.form.errors.location");
		return;
	}
	if (Date.parse(start) <= Date.now()) {
		error.value = t("activity.form.errors.startPast");
		return;
	}
	if (end && Date.parse(end) <= Date.parse(start)) {
		error.value = t("activity.form.errors.endBeforeStart");
		return;
	}
	const isGroup = joinMode.value === "group";
	if (isGroup && !chosenGroup.value) {
		error.value = t("activity.form.errors.group");
		return;
	}
	await run(() =>
		props.save(
			{
				name: name.value,
				description: description.value,
				...moods.value,
				max_participants: max,
				requires_approval: joinMode.value === "request",
				starts_at: startsAt.value,
				ends_at: hasEnd.value ? endsAt.value : null,
				lat: point.lat,
				lng: point.lng,
				categoryIds: categoryIds.value,
				icon: cover.value === "icon" ? icon.value : null,
				groupSlug: isGroup ? (chosenGroup.value?.slug ?? null) : null,
				// Only counts with a group
				membersOnly: isGroup && membersOnly.value,
			},
			cover.value === "photo" ? photo.value : undefined,
		),
	);
};
</script>

<template>
	<form @submit.prevent="onSubmit">
		<!-- The fields in their own stack: the action bar's spacer outside it, so
		     no space-y gap adds to the 24 px above the bar -->
		<div class="space-y-8">
			<ActivityCoverField
				v-model:cover="cover"
				v-model:photo="photo"
				v-model:icon="icon"
				:current="initialPhoto"
			/>
			<!-- Details: plain field cards 16 px apart under one heading, like Vibe -->
			<section class="space-y-3">
				<h2 class="type-section">{{ $t("activity.form.details") }}</h2>
				<div class="space-y-4">
					<UiFieldGroup>
						<UiInput
							v-model="name"
							:label="$t('activity.form.name')"
							:placeholder="$t('activity.form.namePlaceholder')"
							type="text"
							:maxlength="ACTIVITY_NAME_MAX"
							:pattern="`${NO_EMOJI_CHARACTERS}*`"
							:title="$t('activity.form.noEmoji')"
							required
						/>
						<UiTextarea
							v-model="description"
							:label="$t('activity.form.description')"
							:placeholder="$t('activity.form.descriptionPlaceholder')"
							rows="3"
							:maxlength="ACTIVITY_DESCRIPTION_MAX"
						/>
					</UiFieldGroup>
					<fieldset>
						<!-- The rows name themselves, the heading is only for screen readers -->
						<legend class="sr-only">{{ $t("activity.form.when") }}</legend>
						<!-- Like a calendar app: start and end, each a date and a time
						     pill that opens its picker below the row -->
						<UiFieldGroup>
							<ActivityWhenField
								v-model="startsAt"
								v-model:active="whenOpen"
								name="start"
								:label="$t('activity.form.starts')"
								:min-date="today"
								:range-start="startsAt.slice(0, 10)"
								:range-end="endsAt.slice(0, 10)"
								@add="startNextHour"
							>
								<!-- Done: closes the start's picker (the value is saved already) -->
								<button
									v-if="whenOpen?.startsWith('start')"
									type="button"
									:aria-label="$t('common.done')"
									class="grid size-11 shrink-0 hover-grow cursor-pointer place-items-center rounded-pill bg-ink text-cream focus-visible:outline-2 focus-visible:outline-ink"
									@click="whenOpen = null"
								>
									<Icon name="nav:check" class="size-5" aria-hidden="true" />
								</button>
							</ActivityWhenField>
							<ActivityWhenField
								v-model="endsAt"
								v-model:active="whenOpen"
								name="end"
								:label="
									hasEnd
										? $t('activity.form.ends')
										: $t('activity.form.endsOptional')
								"
								:min-date="startsAt.slice(0, 10)"
								:range-start="startsAt.slice(0, 10)"
								:range-end="endsAt.slice(0, 10)"
								:invalid="endBeforeStart"
								@add="addEnd"
							>
								<!-- Done: closes the end's picker (the value is saved already) -->
								<button
									v-if="whenOpen?.startsWith('end')"
									type="button"
									:aria-label="$t('common.done')"
									class="grid size-11 shrink-0 hover-grow cursor-pointer place-items-center rounded-pill bg-ink text-cream focus-visible:outline-2 focus-visible:outline-ink"
									@click="whenOpen = null"
								>
									<Icon name="nav:check" class="size-5" aria-hidden="true" />
								</button>
								<button
									v-if="hasEnd"
									type="button"
									:aria-label="$t('activity.form.removeEnd')"
									class="-mr-3 grid size-11 shrink-0 hover-grow cursor-pointer place-items-center rounded-pill text-muted focus-visible:outline-2 focus-visible:outline-ink"
									@click="removeEnd"
								>
									<Icon name="nav:close" class="size-5" />
								</button>
							</ActivityWhenField>
						</UiFieldGroup>
					</fieldset>
					<fieldset>
						<legend class="sr-only">{{ $t("activity.form.where") }}</legend>
						<ActivityLocationField v-model="location" />
					</fieldset>
					<fieldset class="min-w-0">
						<legend class="sr-only">
							{{ $t("activity.form.participants") }}
						</legend>
						<!-- One paper card, a line between the rows (like the When card) -->
						<div class="divide-y divide-line rounded-card bg-paper px-4">
							<UiStepper
								v-model="maxParticipants"
								:label="$t('activity.form.maxParticipants')"
								:hint="$t('activity.form.youIncluded')"
								icon="nav:users"
								:empty-label="$t('activity.form.noLimit')"
								:min="PARTICIPANTS_MIN"
								:max="PARTICIPANTS_MAX"
							/>
							<UiRadioList
								v-model="joinMode"
								:label="$t('activity.form.whoCanJoin')"
								:options="joinOptions"
							/>
							<!-- Group activity: one row of the card, two small labelled parts
							     like the Categories card: who sees it (chips), which group
							     (chips), and on edit the warning when saving removes people -->
							<div v-if="joinMode === 'group'" class="space-y-4 py-4">
								<div class="space-y-2">
									<p class="type-label">{{ $t("activity.form.whoSeesIt") }}</p>
									<ul
										:aria-label="$t('activity.form.whoSeesIt')"
										class="flex flex-wrap gap-2"
									>
										<li
											v-for="option in VISIBILITY"
											:key="String(option.value)"
										>
											<button
												type="button"
												:aria-pressed="membersOnly === option.value"
												class="chip hover-grow not-aria-pressed:bg-cream"
												@click="membersOnly = option.value"
											>
												<Icon
													:name="option.icon"
													class="size-4"
													aria-hidden="true"
												/>
												{{ $t(option.title) }}
											</button>
										</li>
									</ul>
								</div>
								<div class="space-y-2">
									<p class="type-label">{{ $t("activity.form.whichGroup") }}</p>
									<!-- Chips like the categories, cream on the paper card. Edge to
									     edge of the card (-mx-4) -->
									<ul
										:aria-label="$t('activity.form.group')"
										class="-mx-4 -my-1 flex scrollbar-none gap-2 overflow-x-auto overflow-y-hidden px-4 py-1"
									>
										<li v-for="g in myGroups" :key="g.slug" class="shrink-0">
											<button
												type="button"
												:aria-pressed="groupSlug === g.slug"
												class="chip hover-grow not-aria-pressed:bg-cream"
												@click="groupSlug = g.slug"
											>
												<GroupCover :group="g" class="size-6" />
												{{ g.name }}
											</button>
										</li>
									</ul>
								</div>
								<!-- Edit: who'd be removed by saving this -->
								<UiAlert v-if="removesOutsiders" type="warning">
									{{
										$t("activity.form.removesOutsiders", {
											group: chosenGroup?.name ?? $t("activity.form.theGroup"),
										})
									}}
								</UiAlert>
							</div>
						</div>
					</fieldset>
				</div>
			</section>
			<!-- One section for what it is (categories) and how it feels (mood) -->
			<fieldset class="min-w-0 space-y-4">
				<legend class="mb-3 type-section">
					{{ $t("activity.form.vibe") }}
				</legend>
				<!-- Two paper cards, each with a small label row like the fields -->
				<CategoryPicker
					v-model="categoryIds"
					:label="$t('activity.form.categories')"
					:min="ACTIVITY_CATEGORIES_MIN"
					:max="ACTIVITY_CATEGORIES_MAX"
				/>
				<fieldset class="space-y-3 rounded-card bg-paper p-4">
					<legend class="sr-only">{{ $t("activity.form.mood") }}</legend>
					<p class="type-label" aria-hidden="true">
						{{ $t("activity.form.mood") }}
					</p>
					<MoodSliders v-model="moods" :min="MOOD_MIN" on-paper />
				</fieldset>
			</fieldset>
			<slot />
		</div>
		<!-- On a bar at the bottom (no nav, focus layout), like the activity page -->
		<UiActionBar fixed>
			<UiAlert v-if="error" type="error">
				{{ error }}
			</UiAlert>
			<UiButton
				variant="success"
				class="w-full"
				type="submit"
				:disabled="pending"
			>
				<Icon name="nav:check" class="size-5" aria-hidden="true" />
				{{ pending ? loadingLabel : submitLabel }}
			</UiButton>
		</UiActionBar>
	</form>
</template>
