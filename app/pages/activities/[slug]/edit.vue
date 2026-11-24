<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
definePageMeta({ middleware: "auth" });

useHead({
	title: "Edit activity",
});

const route = useRoute();
const router = useRouter();

// [slug] matches a single route segment, so it is always a string
const slug = () => route.params.slug as string;

const { activity, error: loadError } = await useActivity(slug, { lazy: false });
const { updateActivity } = useActivityActions();

throwIfNotFound(loadError, "Activity not found");

// The form works with category ids and wall times, the API sends whole
// categories and UTC times
const initial = computed(() =>
	activity.value
		? {
				...activity.value,
				starts_at: isoToZurichLocal(activity.value.starts_at),
				ends_at: activity.value.ends_at
					? isoToZurichLocal(activity.value.ends_at)
					: null,
				categoryIds: activity.value.categories.map((c) => c.id),
			}
		: undefined,
);

const saveActivity = async (values: ActivityInput) => {
	await updateActivity(slug(), values);
	// Go back instead of adding the detail page again, so its back button
	// doesn't return to this form. history.state.back is the previous in-app
	// path (Vue Router), null when there is none
	const detailPath = `/activities/${slug()}`;
	if (router.options.history.state.back === detailPath) return router.back();
	return navigateTo(detailPath, { replace: true });
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader :close="`/activities/${route.params.slug}`" />
		<UiPageTitle title="Edit activity" />

		<UiAlert v-if="loadError" type="error">
			{{ apiErrorMessage(loadError) }}
		</UiAlert>

		<!-- Show the form only to the owner (the API checks this again) -->
		<UiAlert v-else-if="!activity?.isOwner" type="error">
			You can only edit your own activities
		</UiAlert>

		<!-- Started activities are locked (the API checks this again) -->
		<UiAlert v-else-if="activity?.isOver" type="error">
			This activity has started and can't be edited anymore
		</UiAlert>

		<ActivityForm
			v-else
			:initial="initial"
			submit-label="Save changes"
			loading-label="Saving..."
			:save="saveActivity"
		/>
	</div>
</template>
