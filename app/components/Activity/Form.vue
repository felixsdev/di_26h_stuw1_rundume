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

// When: wall time in ACTIVITY_TIMEZONE, the value format of datetime-local
// ("YYYY-MM-DDTHH:mm"). The end is optional
const startsAt = ref(props.initial?.starts_at ?? "");
const hasEnd = ref(props.initial?.ends_at != null);
const endsAt = ref(props.initial?.ends_at ?? "");

// Earliest start the picker offers. Set after mounting, so the server-rendered
// attribute doesn't differ from the browser's (the clock moves on in between)
const minStart = ref<string>();
onMounted(() => {
	minStart.value = isoToZurichLocal(new Date().toISOString());
});

// Where: required, set by tapping the map. null = not set yet
const location = ref<MapPoint | null>(
	props.initial?.lat != null && props.initial?.lng != null
		? { lat: props.initial.lat, lng: props.initial.lng }
		: null,
);

const moods = reactive(
	Object.fromEntries(
		MOODS.map(({ key }) => [key, props.initial?.[key] ?? MOOD_DEFAULT]),
	) as Record<MoodKey, number>,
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
		errorMessage.value =
			"Enter a valid date and time (it may fall in a clock change)";
		return;
	}
	if (!location.value) {
		errorMessage.value = "Tap the map to choose a location";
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
				...moods,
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
		<div class="space-y-4">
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
		</div>
		<fieldset class="space-y-4">
			<!-- Count next to the heading: "1 to 3" before one is chosen (at least one is required), then
			     "2 of 3" -->
			<legend class="font-display text-section font-bold text-ink">
				Categories
				<span class="ml-2 font-sans text-sm font-normal text-muted">
					{{
						categoryIds.length
							? `${categoryIds.length} of ${ACTIVITY_CATEGORIES_MAX}`
							: `${ACTIVITY_CATEGORIES_MIN} to ${ACTIVITY_CATEGORIES_MAX}`
					}}
				</span>
			</legend>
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
							:disabled="
								categoriesFull && !categoryIds.includes(category.id)
							"
							@click="toggleCategory(category.id)"
						/>
					</li>
				</ul>
				<UiButton variant="primary" class="w-full" @click="pickerOpen = false">
					Done
				</UiButton>
			</UiDialog>
		</fieldset>
		<fieldset class="space-y-4">
			<legend class="font-display text-section font-bold text-ink">When</legend>
			<!-- Timeline: From and To rows, a dashed line between their dots
			     (from the first dot's center to the last's: rows are h-12) -->
			<div class="relative space-y-2">
				<span
					class="absolute top-6 bottom-6 left-[7px] border-l-2 border-dashed border-muted/40"
					aria-hidden="true"
				/>
				<ActivityWhenField v-model="startsAt" label="From" :min="minStart" />
				<ActivityWhenField
					v-if="hasEnd"
					v-model="endsAt"
					label="To"
					filled
					:min="startsAt || minStart"
				>
					<button
						type="button"
						aria-label="Remove end"
						class="-mr-3 grid size-11 shrink-0 hover-grow cursor-pointer place-items-center text-muted"
						@click="hasEnd = false"
					>
						<Icon name="nav:close" class="size-5" />
					</button>
				</ActivityWhenField>
				<!-- The end is optional: an empty To row until it's added -->
				<div v-else class="flex min-h-12 items-center gap-3">
					<span
						class="relative size-4 shrink-0 rounded-pill border-3 border-line bg-cream"
						aria-hidden="true"
					/>
					<span class="flex-1 text-base text-muted">To</span>
					<button
						type="button"
						class="flex h-12 hover-grow cursor-pointer items-center gap-2 rounded-small bg-sand px-4 text-base text-ink"
						@click="hasEnd = true"
					>
						<Icon name="nav:create" class="size-5" />
						Add end
					</button>
				</div>
			</div>
		</fieldset>
		<fieldset class="space-y-4">
			<legend class="font-display text-section font-bold text-ink">
				Where
			</legend>
			<p class="text-sm text-muted">Tap the map to set where it happens</p>
			<!-- Same height as the map, so nothing jumps while it loads -->
			<div class="h-96 overflow-hidden rounded-card bg-sand">
				<MapView v-model:point="location" class="h-full" />
			</div>
		</fieldset>
		<fieldset class="space-y-4">
			<legend class="font-display text-section font-bold text-ink">Mood</legend>
			<!-- The icon follows the level, like on the activity page -->
			<MoodScale
				v-for="mood in MOODS"
				:key="mood.key"
				v-model="moods[mood.key]"
				:label="mood.label"
				:icon="mood.levels[moods[mood.key] - MOOD_MIN] ?? mood.icon"
			/>
		</fieldset>
		<fieldset class="space-y-4">
			<legend class="font-display text-section font-bold text-ink">
				Participants
			</legend>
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
