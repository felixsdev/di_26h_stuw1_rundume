<script setup lang="ts">
// Create and edit form of an activity. The page passes `save`, which sends the
// values and the photo change and navigates on; anything it throws is shown
// under the form. initialPhoto: URL of the saved photo (edit).
// The cover is required: a photo or an icon (on its pastel color). With an
// icon the photo change stays undefined, the API removes a saved photo.
// Default slot: extra content at the end of the page, above the action bar
// (edit: Delete)
const props = defineProps<{
	initial?: ActivityInput;
	initialPhoto?: string | null;
	submitLabel: string;
	loadingLabel: string;
	save: (values: ActivityInput, photo: PhotoChange) => Promise<unknown>;
}>();

const { categories, error: categoriesError } = await useCategories();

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
const requiresApproval = ref(props.initial?.requires_approval ?? false);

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

// Picker popup: tap a category to select it, tap again to deselect
const pickerOpen = ref(false);
const selectedCategories = computed(() =>
	(categories.value ?? []).filter((c) => categoryIds.value.includes(c.id)),
);

// At the most: the other tiles in the picker are disabled
const categoriesFull = computed(
	() => categoryIds.value.length >= ACTIVITY_CATEGORIES_MAX,
);
const toggleCategory = (id: string) => {
	categoryIds.value = categoryIds.value.includes(id)
		? categoryIds.value.filter((c) => c !== id)
		: [...categoryIds.value, id];
};

// Saving; error also takes the checks' messages below
const { run, pending, error } = useAction();

const onSubmit = async () => {
	// A new photo picked, or the saved one kept (null = removed)
	const hasPhoto =
		photo.value instanceof Blob ||
		(photo.value === undefined && !!props.initialPhoto);
	if (
		(cover.value === "photo" && !hasPhoto) ||
		(cover.value === "icon" && !icon.value) ||
		!cover.value
	) {
		error.value = "Choose a cover photo or an icon.";
		return;
	}
	// Checked here for a quick message, the API checks it again
	if (categoryIds.value.length < ACTIVITY_CATEGORIES_MIN) {
		error.value = "Choose at least one category.";
		return;
	}
	// The name input validates this with its pattern attribute, which textareas don't support
	if (EMOJI_PATTERN.test(description.value)) {
		error.value = "Description can't contain emoji.";
		return;
	}
	// The stepper keeps it in range, the API checks it again
	const max = maxParticipants.value;
	// Checked here for a quick message, the API checks it again
	const start = zurichLocalToIso(startsAt.value);
	const end = hasEnd.value ? zurichLocalToIso(endsAt.value) : null;
	if (!start || (hasEnd.value && !end)) {
		error.value = !startsAt.value
			? "Choose when it starts."
			: "Enter a valid time (it may fall in a clock change).";
		return;
	}
	if (!location.value) {
		error.value = "Choose a location.";
		return;
	}
	if (Date.parse(start) <= Date.now()) {
		error.value = "Start must be in the future.";
		return;
	}
	if (end && Date.parse(end) <= Date.parse(start)) {
		error.value = "End must be after the start.";
		return;
	}
	await run(() =>
		props.save(
			{
				name: name.value,
				description: description.value,
				...moods.value,
				max_participants: max,
				requires_approval: requiresApproval.value,
				starts_at: startsAt.value,
				ends_at: hasEnd.value ? endsAt.value : null,
				lat: location.value?.lat ?? null,
				lng: location.value?.lng ?? null,
				categoryIds: categoryIds.value,
				icon: cover.value === "icon" ? icon.value : null,
			},
			cover.value === "photo" ? photo.value : undefined,
		),
	);
};
</script>

<template>
	<form class="space-y-8" @submit.prevent="onSubmit">
		<ActivityCoverField
			v-model:cover="cover"
			v-model:photo="photo"
			v-model:icon="icon"
			:current="initialPhoto"
		/>
		<!-- Details: plain field cards 16 px apart under one heading, like Vibe -->
		<section class="space-y-4">
			<h2 class="type-section">Details</h2>
			<UiFieldGroup>
				<UiInput
					v-model="name"
					label="Name"
					placeholder="e.g. Sunset hike on the Rigi"
					type="text"
					:maxlength="ACTIVITY_NAME_MAX"
					:pattern="`${NO_EMOJI_CHARACTERS}*`"
					title="No emoji"
					required
				/>
				<UiTextarea
					v-model="description"
					label="Description (optional)"
					placeholder="What will you do? What should people bring?"
					rows="3"
					:maxlength="ACTIVITY_DESCRIPTION_MAX"
				/>
			</UiFieldGroup>
			<fieldset>
				<!-- The rows name themselves, the heading is only for screen readers -->
				<legend class="sr-only">When</legend>
				<!-- Like a calendar app: start and end, each a date and a time
				     pill that opens its picker below the row -->
				<UiFieldGroup>
					<ActivityWhenField
						v-model="startsAt"
						v-model:active="whenOpen"
						name="start"
						label="Starts"
						:min-date="today"
						:range-start="startsAt.slice(0, 10)"
						:range-end="endsAt.slice(0, 10)"
						@add="startNextHour"
					/>
					<ActivityWhenField
						v-model="endsAt"
						v-model:active="whenOpen"
						name="end"
						:label="hasEnd ? 'Ends' : 'Ends (optional)'"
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
							aria-label="Done"
							class="grid size-11 shrink-0 hover-grow cursor-pointer place-items-center rounded-pill bg-ink text-cream focus-visible:outline-2 focus-visible:outline-ink"
							@click="whenOpen = null"
						>
							<Icon name="nav:check" class="size-5" aria-hidden="true" />
						</button>
						<button
							v-if="hasEnd"
							type="button"
							aria-label="Remove end"
							class="-mr-3 grid size-11 shrink-0 hover-grow cursor-pointer place-items-center text-muted"
							@click="removeEnd"
						>
							<Icon name="nav:close" class="size-5" />
						</button>
					</ActivityWhenField>
				</UiFieldGroup>
			</fieldset>
			<fieldset>
				<legend class="sr-only">Where</legend>
				<ActivityLocationField v-model="location" />
			</fieldset>
			<fieldset>
				<legend class="sr-only">Participants</legend>
				<!-- One paper card, a line between the rows (like the When card) -->
				<div class="divide-y divide-line rounded-card bg-paper px-4">
					<UiStepper
						v-model="maxParticipants"
						label="Max. participants"
						hint="You included"
						icon="nav:users"
						empty-label="No limit"
						:min="PARTICIPANTS_MIN"
						:max="PARTICIPANTS_MAX"
					/>
					<UiRadioList
						v-model="requiresApproval"
						label="Who can join"
						:options="[
							{
								value: false,
								icon: 'nav:globe',
								title: 'Anyone',
								description: 'Everyone in the app can join right away',
							},
							{
								value: true,
								icon: 'nav:user-check',
								title: 'After request',
								description: 'You accept each person yourself',
							},
						]"
					/>
				</div>
			</fieldset>
		</section>
		<!-- One section for what it is (categories) and how it feels (mood) -->
		<fieldset class="space-y-4">
			<legend class="type-section">Vibe</legend>
			<!-- Two paper cards, each with a small label row like the fields -->
			<fieldset class="space-y-3 rounded-card bg-paper p-4">
				<legend class="sr-only">Categories</legend>
				<!-- The count: "1 to 3" before one is chosen (at least one is
				     required), then "2 of 3" -->
				<p class="flex justify-between type-label">
					<span aria-hidden="true">Categories</span>
					<span>
						{{
							categoryIds.length
								? `${categoryIds.length} of ${ACTIVITY_CATEGORIES_MAX}`
								: `${ACTIVITY_CATEGORIES_MIN} to ${ACTIVITY_CATEGORIES_MAX}`
						}}
					</span>
				</p>
				<div class="space-y-2">
					<UiAlert v-if="categoriesError" type="error">
						{{ apiErrorMessage(categoriesError) }}
					</UiAlert>
					<!-- The chosen ones as tiles, + opens the picker. Tapping a tile
					     opens it too, so nothing is removed by accident -->
					<ul
						class="-mx-4 -my-1 flex scrollbar-none items-center gap-2 overflow-x-auto overflow-y-hidden px-4 py-1"
					>
						<li
							v-for="category in selectedCategories"
							:key="category.id"
							class="shrink-0"
						>
							<CategoryTile
								:slug="category.slug"
								:icon="category.icon"
								:name="category.name"
								on-paper
								@click="pickerOpen = true"
							/>
						</li>
						<!-- Dashed tile, same size as the chosen ones: a small ink circle
						     with a thick cream plus over "Add". Gone once the most are
						     chosen (tapping a tile still opens the picker). The plus is
						     drawn inline: icons are masks, so their stroke can't be made
						     thicker -->
						<li v-if="!categoriesFull" class="shrink-0">
							<button
								type="button"
								class="flex size-28 hover-grow cursor-pointer flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-muted/40 text-sm font-bold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
								aria-label="Add categories"
								@click="pickerOpen = true"
							>
								<span
									class="grid size-8 place-items-center rounded-pill bg-ink text-cream"
								>
									<svg
										viewBox="0 0 16 16"
										class="size-3"
										fill="none"
										stroke="currentColor"
										stroke-width="3"
										stroke-linecap="round"
										aria-hidden="true"
									>
										<path
											d="M8.1 2.2C7.9 5.7 7.9 10.1 8 13.8M2.2 8.1C5.8 7.8 10.1 7.9 13.8 8.2"
										/>
									</svg>
								</span>
								Add
							</button>
						</li>
					</ul>
				</div>
				<UiDialog v-model:open="pickerOpen" title="Categories">
					<ul class="flex flex-wrap justify-center gap-2">
						<li v-for="category in categories" :key="category.id">
							<CategoryTile
								:slug="category.slug"
								:icon="category.icon"
								:name="category.name"
								:selected="categoryIds.includes(category.id)"
								:disabled="categoriesFull && !categoryIds.includes(category.id)"
								@click="toggleCategory(category.id)"
							/>
						</li>
					</ul>
					<UiButton
						variant="primary"
						class="w-full"
						@click="pickerOpen = false"
					>
						Done
					</UiButton>
				</UiDialog>
			</fieldset>
			<fieldset class="space-y-3 rounded-card bg-paper p-4">
				<legend class="sr-only">Mood</legend>
				<p class="type-label" aria-hidden="true">Mood</p>
				<MoodSliders v-model="moods" :min="MOOD_MIN" on-paper />
			</fieldset>
		</fieldset>
		<slot />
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
