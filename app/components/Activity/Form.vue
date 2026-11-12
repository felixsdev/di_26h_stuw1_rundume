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

const { data: categories, error: categoriesError } =
	await useFetch("/api/categories");

const name = ref(props.initial?.name ?? "");
const description = ref(props.initial?.description ?? "");
const categoryIds = ref<string[]>(props.initial?.categoryIds ?? []);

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
	loading.value = true;
	errorMessage.value = "";
	try {
		await props.save({
			name: name.value,
			description: description.value,
			...moods,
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
			<legend class="pb-2 text-lg font-semibold">Mood</legend>
			<MoodScale v-model="moods.mood_energy" label="Energy" />
			<MoodScale v-model="moods.mood_social" label="Social" />
			<MoodScale v-model="moods.mood_adventure" label="Adventure" />
		</fieldset>
		<fieldset class="space-y-2">
			<legend class="pb-2 text-lg font-semibold">Categories</legend>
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
					<Icon :name="`lucide:${category.icon}`" class="size-4" />
					<span>{{ category.name }}</span>
				</UiButton>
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
