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

		<p
			v-if="loadError"
			class="border border-red-700 bg-red-100 p-4 text-base text-red-700"
		>
			{{ apiErrorMessage(loadError) }}
		</p>

		<p
			v-else-if="!isOwner"
			class="border border-gray-200 bg-gray-100 p-4 text-base"
		>
			You can only edit your own activities
		</p>

		<form v-else class="space-y-8" @submit.prevent="saveActivity">
			<div class="space-y-4">
				<input
					v-model="name"
					type="text"
					placeholder="Name"
					:maxlength="ACTIVITY_NAME_MAX"
					required
					class="block w-full border border-gray-200 border-b-gray-950 bg-gray-100 p-4 text-base text-gray-950 placeholder:text-gray-500 transition-colors duration-300 focus:border-gray-950 focus:bg-gray-50 focus:outline-gray-950"
				/>
				<textarea
					v-model="description"
					placeholder="Description"
					rows="4"
					:maxlength="ACTIVITY_DESCRIPTION_MAX"
					required
					class="block w-full border border-gray-200 border-b-gray-950 bg-gray-100 p-4 text-base text-gray-950 placeholder:text-gray-500 transition-colors duration-300 focus:border-gray-950 focus:bg-gray-50 focus:outline-gray-950"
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
				<p
					v-if="categoriesError"
					class="border border-red-700 bg-red-100 p-4 text-base text-red-700"
				>
					{{ apiErrorMessage(categoriesError) }}
				</p>
				<p v-else class="text-sm text-gray-500">Choose at least one</p>
				<div class="flex flex-wrap gap-2">
					<ButtonApp
						v-for="category in categories"
						:key="category.id"
						:pressed="categoryIds.includes(category.id)"
						@click="toggleCategory(category.id)"
					>
						{{ category.name }}
					</ButtonApp>
				</div>
			</fieldset>
			<div class="space-y-4">
				<div
					v-if="errorMessage"
					class="border border-red-700 bg-red-100 p-4 text-base text-red-700"
				>
					{{ errorMessage }}
				</div>
				<ButtonApp
					color="orange"
					class="w-full"
					type="submit"
					:disabled="loading"
				>
					{{ loading ? "Saving..." : "Save changes" }}
				</ButtonApp>
			</div>
		</form>
	</main>
</template>
