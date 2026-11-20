<script setup lang="ts">
// Create and edit form of an activity. The page passes `save`, which sends the
// values and navigates on; anything it throws is shown under the form
const props = defineProps<{
	initial?: ActivityInput;
	submitLabel: string;
	loadingLabel: string;
	color: "green" | "orange";
	save: (values: ActivityInput) => Promise<unknown>;
}>();

const { categories, error: categoriesError } = await useCategories();

const name = ref(props.initial?.name ?? "");
const description = ref(props.initial?.description ?? "");
const categoryIds = ref<string[]>(props.initial?.categoryIds ?? []);

// Participants: no limit or a number of spots, and whether the owner accepts
// each request. The number field works with text, so it's converted on submit
const limited = ref(props.initial?.max_participants != null);
const maxParticipants = ref(String(props.initial?.max_participants ?? ""));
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

// Where: optional, set by tapping the map. null = no location
const location = ref<MapPoint | null>(
	props.initial?.lat != null && props.initial?.lng != null
		? { lat: props.initial.lat, lng: props.initial.lng }
		: null,
);

const moods = reactive({
	mood_energy: props.initial?.mood_energy ?? MOOD_DEFAULT,
	mood_social: props.initial?.mood_social ?? MOOD_DEFAULT,
	mood_adventure: props.initial?.mood_adventure ?? MOOD_DEFAULT,
});

// Tap a category to select it, tap again to deselect
const toggleCategory = (id: string) => {
	categoryIds.value = categoryIds.value.includes(id)
		? categoryIds.value.filter((c) => c !== id)
		: [...categoryIds.value, id];
};

const loading = ref(false);
const errorMessage = ref("");

const onSubmit = async () => {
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
	// The number field checks this with min/max/required, the API checks it again
	const max = limited.value ? Number(maxParticipants.value) : null;
	if (
		max !== null &&
		(!Number.isInteger(max) || max < PARTICIPANTS_MIN || max > PARTICIPANTS_MAX)
	) {
		errorMessage.value = `Participant limit must be a whole number from ${PARTICIPANTS_MIN} to ${PARTICIPANTS_MAX}`;
		return;
	}
	// Checked here for a quick message, the API checks it again
	const start = zurichLocalToIso(startsAt.value);
	const end = hasEnd.value ? zurichLocalToIso(endsAt.value) : null;
	if (!start || (hasEnd.value && !end)) {
		errorMessage.value =
			"Enter a valid date and time (it may fall in a clock change)";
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
		await props.save({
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
		});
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
			<UiInput
				v-model="name"
				label="Name"
				type="text"
				:maxlength="ACTIVITY_NAME_MAX"
				:pattern="`${NO_EMOJI_CHARACTERS}*`"
				title="No emoji"
				required
			/>
			<UiTextarea
				v-model="description"
				label="Description"
				rows="4"
				:maxlength="ACTIVITY_DESCRIPTION_MAX"
				required
			/>
		</div>
		<fieldset class="space-y-4">
			<legend class="text-lg font-semibold">When</legend>
			<p class="text-sm text-gray-500">Swiss time</p>
			<UiInput
				v-model="startsAt"
				label="Start"
				type="datetime-local"
				:min="minStart"
				required
			/>
			<div class="grid grid-cols-2 gap-2">
				<UiButton :pressed="!hasEnd" @click="hasEnd = false">No end</UiButton>
				<UiButton :pressed="hasEnd" @click="hasEnd = true">Ends</UiButton>
			</div>
			<UiInput
				v-if="hasEnd"
				v-model="endsAt"
				label="End"
				type="datetime-local"
				:min="startsAt || minStart"
				required
			/>
		</fieldset>
		<fieldset class="space-y-4">
			<legend class="text-lg font-semibold">Where</legend>
			<p class="text-sm text-gray-500">
				Optional. Tap the map to set where it happens
			</p>
			<!-- Same height as the map, so nothing jumps while it loads -->
			<div class="h-96 bg-gray-100">
				<MapView
					v-model:point="location"
					class="h-full border border-gray-200"
				/>
			</div>
			<UiButton v-if="location" class="w-full" @click="location = null">
				Remove location
			</UiButton>
		</fieldset>
		<fieldset class="space-y-4">
			<legend class="text-lg font-semibold">Mood</legend>
			<MoodScale v-model="moods.mood_energy" label="Energy" />
			<MoodScale v-model="moods.mood_social" label="Social" />
			<MoodScale v-model="moods.mood_adventure" label="Adventure" />
		</fieldset>
		<fieldset class="space-y-4">
			<legend class="text-lg font-semibold">Participants</legend>
			<div class="space-y-2">
				<p class="text-sm text-gray-500">
					How many can take part, you included
				</p>
				<div class="grid grid-cols-2 gap-2">
					<UiButton :pressed="!limited" @click="limited = false">
						No limit
					</UiButton>
					<UiButton :pressed="limited" @click="limited = true">
						Limited
					</UiButton>
				</div>
			</div>
			<UiInput
				v-if="limited"
				v-model="maxParticipants"
				label="Number of spots"
				type="number"
				inputmode="numeric"
				:min="PARTICIPANTS_MIN"
				:max="PARTICIPANTS_MAX"
				step="1"
				required
			/>
			<div class="space-y-2">
				<p class="text-sm text-gray-500">Who can join</p>
				<div class="grid grid-cols-2 gap-2">
					<UiButton
						:pressed="!requiresApproval"
						@click="requiresApproval = false"
					>
						Anyone
					</UiButton>
					<UiButton
						:pressed="requiresApproval"
						@click="requiresApproval = true"
					>
						After request
					</UiButton>
				</div>
			</div>
		</fieldset>
		<fieldset class="space-y-4">
			<legend class="text-lg font-semibold">Categories</legend>
			<div class="space-y-2">
				<UiAlert v-if="categoriesError" type="error">
					{{ apiErrorMessage(categoriesError) }}
				</UiAlert>
				<p v-else class="text-sm text-gray-500">Choose at least one</p>
				<div class="flex flex-wrap gap-2">
					<UiButton
						v-for="category in categories"
						:key="category.id"
						:pressed="categoryIds.includes(category.id)"
						@click="toggleCategory(category.id)"
					>
						<Icon :name="`category:${category.icon}`" class="size-4" />
						<span>{{ category.name }}</span>
					</UiButton>
				</div>
			</div>
		</fieldset>
		<div class="space-y-4">
			<UiAlert v-if="errorMessage" type="error">
				{{ errorMessage }}
			</UiAlert>
			<UiButton :color="color" class="w-full" type="submit" :disabled="loading">
				{{ loading ? loadingLabel : submitLabel }}
			</UiButton>
		</div>
	</form>
</template>
