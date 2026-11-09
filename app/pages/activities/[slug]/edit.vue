<script setup lang="ts">
useHead({
	title: "Edit activity",
});

const route = useRoute();
const router = useRouter();

const [
	{ data: activity, error: loadError },
	{ data: categories, error: categoriesError },
] =
	await Promise.all([
		useFetch(() => `/api/activities/${route.params.slug}`),
		useFetch("/api/categories"),
	]);

// Prefill the form with the current values
const name = ref(activity.value?.name ?? "");
const description = ref(activity.value?.description ?? "");
const categoryIds = ref<string[]>(activity.value?.categoryIds ?? []);

// Remove emoji as soon as they're typed or pasted
watch(name, (value) => (name.value = removeEmoji(value)));
watch(description, (value) => (description.value = removeEmoji(value)));

const moods = reactive({
	mood_energy: activity.value?.mood_energy ?? 3,
	mood_social: activity.value?.mood_social ?? 3,
	mood_adventure: activity.value?.mood_adventure ?? 3,
});

// Show the form only to the owner (the API checks this again)
const isOwner = computed(() => !!activity.value?.isOwner);

// Tap a category to select it, tap again to deselect
const toggleCategory = (id: string) => {
	categoryIds.value = categoryIds.value.includes(id)
		? categoryIds.value.filter((c) => c !== id)
		: [...categoryIds.value, id];
};
const loading = ref(false);
const errorMessage = ref("");

const saveActivity = async () => {
	// Checked here for a quick message, the API checks it again
	if (categoryIds.value.length < ACTIVITY_CATEGORIES_MIN) {
		errorMessage.value = "Choose at least one category";
		return;
	}
	loading.value = true;
	errorMessage.value = "";
	try {
		await $fetch(`/api/activities/${route.params.slug}`, {
			method: "PATCH",
			body: {
				name: name.value,
				description: description.value,
				...moods,
				categoryIds: categoryIds.value,
			},
		});
		// Go back instead of adding the detail page again, so its back button
		// doesn't return to this form
		const detailPath = `/activities/${route.params.slug}`;
		if (router.options.history.state.back === detailPath) return router.back();
		return navigateTo(detailPath, { replace: true });
	} catch (error) {
		errorMessage.value = apiErrorMessage(error);
	} finally {
		loading.value = false;
	}
};
</script>

<template>
	<main class="space-y-4 px-4 py-6">
		<NavHeader title="Edit activity" :back="`/activities/${route.params.slug}`" />

		<UiAlert v-if="loadError" type="error">
			{{ apiErrorMessage(loadError) }}
		</UiAlert>

		<UiAlert v-else-if="!isOwner">
			You can only edit your own activities
		</UiAlert>

		<form v-else class="space-y-8" @submit.prevent="saveActivity">
			<div class="space-y-4">
				<UiInput
					v-model="name"
					type="text"
					placeholder="Name"
					:maxlength="ACTIVITY_NAME_MAX"
					required
				/>
				<UiTextarea
					v-model="description"
					placeholder="Description"
					rows="4"
					:maxlength="ACTIVITY_DESCRIPTION_MAX"
					required
				/>
			</div>
			<fieldset class="space-y-4">
				<legend class="pb-2 text-lg font-semibold">Mood</legend>
				<MoodScale
					v-for="field in MOOD_FIELDS"
					:key="field.key"
					v-model="moods[field.key]"
					:label="field.label"
				/>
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
						{{ category.name }}
					</UiButton>
				</div>
			</fieldset>
			<div class="space-y-4">
				<UiAlert v-if="errorMessage" type="error">
					{{ errorMessage }}
				</UiAlert>
				<UiButton
					color="orange"
					class="w-full"
					type="submit"
					:disabled="loading"
				>
					{{ loading ? "Saving..." : "Save changes" }}
				</UiButton>
			</div>
		</form>
	</main>
</template>
