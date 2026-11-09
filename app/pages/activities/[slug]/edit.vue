<script setup lang="ts">
useHead({
	title: "Edit activity",
});

const route = useRoute();
const router = useRouter();
const previousPath = usePreviousPath();

const { data: activity, error: loadError } = await useFetch(
	() => `/api/activities/${route.params.slug}`,
);

// Show the form only to the owner (the API checks this again)
const isOwner = computed(() => !!activity.value?.isOwner);

// The form works with category ids, the API sends whole categories
const initial = computed(() =>
	activity.value
		? {
				...activity.value,
				categoryIds: activity.value.categories.map((c) => c.id),
			}
		: undefined,
);

const saveActivity = async (values: ActivityInput) => {
	await $fetch(`/api/activities/${route.params.slug}`, {
		method: "PATCH",
		body: values,
	});
	// Go back instead of adding the detail page again, so its back button
	// doesn't return to this form
	const detailPath = `/activities/${route.params.slug}`;
	if (previousPath() === detailPath) return router.back();
	return navigateTo(detailPath, { replace: true });
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader title="Edit activity" :back="`/activities/${route.params.slug}`" />

		<UiAlert v-if="loadError" type="error">
			{{ apiErrorMessage(loadError) }}
		</UiAlert>

		<UiAlert v-else-if="!isOwner">You can only edit your own activities</UiAlert>

		<ActivityForm
			v-else
			:initial="initial"
			color="orange"
			submit-label="Save changes"
			loading-label="Saving..."
			:save="saveActivity"
		/>
	</div>
</template>
