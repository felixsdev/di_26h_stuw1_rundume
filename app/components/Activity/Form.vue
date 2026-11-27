<script setup lang="ts">
// Create and edit form of an activity. The page passes `save`, which sends the
// values and the photo change and navigates on; anything it throws is shown
// under the form. initialPhoto: URL of the saved photo (edit).
// The cover is required: a photo or an icon (on its pastel color). With an
// icon the photo change stays undefined, the API removes a saved photo
const props = defineProps<{
	initial?: ActivityInput;
	initialPhoto?: string | null;
	submitLabel: string;
	loadingLabel: string;
	save: (values: ActivityInput, photo: PhotoChange) => Promise<unknown>;
}>();

const { categories, error: categoriesError } = await useCategories();
const { activityIcons } = useRuntimeConfig().public;

const photo = ref<PhotoChange>();
const icon = ref<string | null>(props.initial?.icon ?? null);
// Which cover the form shows and saves. A new activity starts on Photo
const cover = ref<"photo" | "icon">(icon.value ? "icon" : "photo");
const name = ref(props.initial?.name ?? "");
const description = ref(props.initial?.description ?? "");
const categoryIds = ref<string[]>(props.initial?.categoryIds ?? []);

// Participants: a number of spots (null = all, no limit), and whether the
// owner accepts each request
const maxParticipants = ref<number | null>(
	props.initial?.max_participants ?? null,
);
const requiresApproval = ref(props.initial?.requires_approval ?? false);

// When: one day, a start time and an optional end time, as wall time in
// ACTIVITY_TIMEZONE. The API gets "YYYY-MM-DDTHH:mm" (like datetime-local).
// An end not after the start is on the next day (an evening that runs past
// midnight). "" = not set
const date = ref(props.initial?.starts_at?.slice(0, 10) ?? "");
const startTime = ref(props.initial?.starts_at?.slice(11, 16) ?? "");
const endTime = ref(props.initial?.ends_at?.slice(11, 16) ?? "");
const hasEnd = computed(() => endTime.value !== "");
const endsNextDay = computed(
	() =>
		hasEnd.value && startTime.value !== "" && endTime.value <= startTime.value,
);
const startsAt = computed(() =>
	date.value && startTime.value ? `${date.value}T${startTime.value}` : "",
);
const endsAt = computed(() =>
	date.value && hasEnd.value
		? `${endsNextDay.value ? addDays(date.value, 1) : date.value}T${endTime.value}`
		: "",
);

// Earliest start the picker offers. Set after mounting, so the server-rendered
// attribute doesn't differ from the browser's (the clock moves on in between)
const minStart = ref<string>();
onMounted(() => {
	minStart.value = isoToZurichLocal(new Date().toISOString());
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

const loading = ref(false);
const errorMessage = ref("");

const onSubmit = async () => {
	// A new photo picked, or the saved one kept (null = removed)
	const hasPhoto =
		photo.value instanceof Blob ||
		(photo.value === undefined && !!props.initialPhoto);
	if (cover.value === "photo" && !hasPhoto) {
		errorMessage.value = "Choose a photo, or an icon instead";
		return;
	}
	if (cover.value === "icon" && !icon.value) {
		errorMessage.value = "Choose an icon, or a photo instead";
		return;
	}
	// Checked here for a quick message, the API checks it again
	if (categoryIds.value.length < ACTIVITY_CATEGORIES_MIN) {
		errorMessage.value = "Choose at least one category";
		return;
	}
	// The name input validates this with its pattern attribute, which textareas don't support
	if (EMOJI_PATTERN.test(description.value)) {
		errorMessage.value = "Description can't contain emoji";
		return;
	}
	// The stepper keeps it in range, the API checks it again
	const max = maxParticipants.value;
	// Checked here for a quick message, the API checks it again
	const start = zurichLocalToIso(startsAt.value);
	const end = hasEnd.value ? zurichLocalToIso(endsAt.value) : null;
	if (!start || (hasEnd.value && !end)) {
		errorMessage.value = !startsAt.value
			? "Choose a date and a start time"
			: "Enter a valid time (it may fall in a clock change)";
		return;
	}
	if (!location.value) {
		errorMessage.value = "Choose a location";
		return;
	}
	if (Date.parse(start) <= Date.now()) {
		errorMessage.value = "Start must be in the future";
		return;
	}
	if (end && Date.parse(end) <= Date.parse(start)) {
		errorMessage.value = "End must be after the start";
		return;
	}
	loading.value = true;
	errorMessage.value = "";
	try {
		await props.save(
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
		);
	} catch (error) {
		errorMessage.value = apiErrorMessage(error);
	} finally {
		loading.value = false;
	}
};
</script>

<template>
	<form class="space-y-8" @submit.prevent="onSubmit">
		<div class="min-w-0">
			<UiTabs
				v-model="cover"
				label="Cover"
				:tabs="[
					{ value: 'photo', label: 'Photo' },
					{ value: 'icon', label: 'Icon' },
				]"
			>
				<UiPhotoInput
					v-if="cover === 'photo'"
					v-model="photo"
					:current="initialPhoto"
				/>
				<!-- min-w-0: a fieldset is min-content wide by default, which
				     would stretch the page to fit the icon row -->
				<fieldset v-else class="min-w-0 space-y-2">
					<legend class="sr-only">Icon</legend>
					<ActivityCover
						:photo="null"
						:icon="icon"
						class="aspect-video w-full rounded-card"
					/>
					<!-- Scrolls sideways edge to edge like the likes' icons (py-1:
					     room for a chip to grow on hover) -->
					<div
						class="-mx-4 -my-1 flex scrollbar-none gap-2 overflow-x-auto overflow-y-hidden px-4 py-1"
					>
						<label
							v-for="name in activityIcons"
							:key="name"
							class="relative chip size-11 hover-grow px-0 has-checked:bg-ink has-checked:text-cream has-focus-visible:outline-2 has-focus-visible:outline-ink"
						>
							<input
								v-model="icon"
								type="radio"
								name="activity-icon"
								:value="name"
								class="sr-only"
							/>
							<Icon :name="`activity:${name}`" class="size-7" />
							<span class="sr-only">{{ activityIconLabel(name) }}</span>
						</label>
					</div>
				</fieldset>
			</UiTabs>
		</div>
		<!-- Details: plain field cards 16 px apart under one heading, like Vibe -->
		<section class="space-y-4">
			<h2 class="font-display text-section font-bold text-ink">Details</h2>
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
					label="Description · optional"
					placeholder="What's it about? What should people bring?"
					rows="3"
					:maxlength="ACTIVITY_DESCRIPTION_MAX"
				/>
			</UiFieldGroup>
			<fieldset>
				<!-- The rows name themselves, the heading is only for screen readers -->
				<legend class="sr-only">When</legend>
				<!-- Like a calendar event: the day, then the times -->
				<UiFieldGroup>
					<ActivityWhenField
						v-model="date"
						type="date"
						icon="nav:calendar"
						label="Date"
						placeholder="Choose a day"
						:min="minStart?.slice(0, 10)"
						required
					/>
					<ActivityWhenField
						v-model="startTime"
						type="time"
						icon="nav:clock"
						label="Starts"
						placeholder="Choose a time"
						required
					/>
					<ActivityWhenField
						v-model="endTime"
						type="time"
						icon="nav:clock"
						label="Ends · optional"
						placeholder="Add an end time"
						:note="endsNextDay ? 'next day' : undefined"
					>
						<button
							v-if="hasEnd"
							type="button"
							aria-label="Remove end time"
							class="-mr-3 grid size-11 shrink-0 hover-grow cursor-pointer place-items-center text-muted"
							@click="endTime = ''"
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
			<legend class="font-display text-section font-bold text-ink">Vibe</legend>
			<!-- Two paper cards, each with a small label row like the fields -->
			<fieldset class="space-y-3 rounded-card bg-paper p-4">
				<legend class="sr-only">Categories</legend>
				<!-- The count: "1 to 3" before one is chosen (at least one is
				     required), then "2 of 3" -->
				<p class="flex justify-between text-sm text-muted">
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
						     with a thick paper plus over "Add". Gone once the most are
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
									class="grid size-8 place-items-center rounded-pill bg-ink text-paper"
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
										<path d="M8.1 2.2C7.9 5.7 7.9 10.1 8 13.8M2.2 8.1C5.8 7.8 10.1 7.9 13.8 8.2" />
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
					<UiButton variant="primary" class="w-full" @click="pickerOpen = false">
						Done
					</UiButton>
				</UiDialog>
			</fieldset>
			<fieldset class="space-y-3 rounded-card bg-paper p-4">
				<legend class="sr-only">Mood</legend>
				<p class="text-sm text-muted" aria-hidden="true">Mood</p>
				<MoodSliders v-model="moods" :min="MOOD_MIN" on-paper />
			</fieldset>
		</fieldset>
		<!-- Fixed at the bottom in place of the nav, like the activity page -->
		<UiActionBar fixed>
			<UiAlert v-if="errorMessage" type="error">
				{{ errorMessage }}
			</UiAlert>
			<UiButton
				variant="success"
				class="w-full"
				type="submit"
				:disabled="loading"
			>
				{{ loading ? loadingLabel : submitLabel }}
			</UiButton>
		</UiActionBar>
	</form>
</template>
