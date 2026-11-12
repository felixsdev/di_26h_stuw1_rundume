<script setup lang="ts">
const route = useRoute();

// [slug] matches a single route segment, so it is always a string
const slug = () => route.params.slug as string;

// Pass a getter, so the data is refetched when the slug changes
const { activity, error } = await useActivity(slug);
const { deleteActivity } = useActivityActions();

// A missing activity gets the real 404 page (error.vue), like an unknown URL
if (error.value?.status === 404) {
	throw createError({
		status: 404,
		statusText: "Activity not found",
		fatal: true,
	});
}

// Getter so the title updates once the data has loaded
useHead({
	title: () => activity.value?.name,
});

const onDelete = async () => {
	await deleteActivity(slug());
	// Replace, so Back doesn't return to the deleted activity
	return navigateTo("/calendar", { replace: true });
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader :title="activity?.name" back="/categories" />

		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>

		<template v-else-if="activity">
			<p class="text-base whitespace-pre-line">{{ activity.description }}</p>

			<section class="space-y-4">
				<MoodScale
					readonly
					:model-value="activity.mood_energy"
					label="Energy"
				/>
				<MoodScale
					readonly
					:model-value="activity.mood_social"
					label="Social"
				/>
				<MoodScale
					readonly
					:model-value="activity.mood_adventure"
					label="Adventure"
				/>
			</section>

			<section v-if="activity.categories.length" class="space-y-2">
				<h2 class="pb-2 text-lg font-semibold">Categories</h2>
				<ul class="space-y-2">
					<li v-for="category in activity.categories" :key="category.id">
						<CategoryCard
							:name="category.name"
							:slug="category.slug"
							:icon="category.icon"
						/>
					</li>
				</ul>
			</section>

			<!-- Only the owner sees these (the API checks this again) -->
			<template v-if="activity.isOwner">
				<UiButton
					color="orange"
					:to="`/activities/${activity.slug}/edit`"
					class="w-full"
				>
					Edit activity
				</UiButton>
				<UiConfirmButton
					label="Delete activity"
					question="Delete this activity? This can't be undone."
					cancel-label="Cancel"
					confirm-label="Yes, delete activity"
					loading-label="Deleting..."
					:action="onDelete"
				/>
			</template>
		</template>
	</div>
</template>
