<script setup lang="ts">
useHead({
	title: "New activity",
});

const { data: categories, error: categoriesError } =
	await useFetch("/api/categories");

const name = ref("");
const description = ref("");
const categoryIds = ref<string[]>([]);

// Remove emoji as soon as they're typed or pasted
watch(name, (value) => (name.value = removeEmoji(value)));
watch(description, (value) => (description.value = removeEmoji(value)));

const moods = reactive({
	mood_energy: 3,
	mood_social: 3,
	mood_adventure: 3,
});

// Tap a category to select it, tap again to deselect
const toggleCategory = (id: string) => {
	categoryIds.value = categoryIds.value.includes(id)
		? categoryIds.value.filter((c) => c !== id)
		: [...categoryIds.value, id];
};
const loading = ref(false);
const errorMessage = ref("");

const createActivity = async () => {
	// Checked here for a quick message, the API checks it again
	if (categoryIds.value.length < ACTIVITY_CATEGORIES_MIN) {
		errorMessage.value = "Choose at least one category";
		return;
	}
	loading.value = true;
	errorMessage.value = "";
	try {
		await $fetch("/api/activities", {
			method: "POST",
			body: {
				name: name.value,
				description: description.value,
				...moods,
				categoryIds: categoryIds.value,
			},
		});
		return navigateTo("/calendar");
	} catch (error) {
		errorMessage.value = apiErrorMessage(error);
	} finally {
		loading.value = false;
	}
};
</script>

<template>
	<main class="space-y-4 px-4 py-6">
		<NavHeader title="New activity" back="/calendar" />

		<form class="space-y-8" @submit.prevent="createActivity">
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
						<Icon
							v-if="category.icon"
							:name="`lucide:${category.icon}`"
							class="size-4"
						/>
						<span>{{ category.name }}</span>
					</UiButton>
				</div>
			</fieldset>
			<div class="space-y-4">
				<UiAlert v-if="errorMessage" type="error">
					{{ errorMessage }}
				</UiAlert>
				<UiButton color="green" class="w-full" type="submit" :disabled="loading">
					{{ loading ? "Creating..." : "Create activity" }}
				</UiButton>
			</div>
		</form>
	</main>
</template>
