<script setup lang="ts">
const route = useRoute();

// Getter URL so the data reloads when navigating between activities
const { data: activity, error } = await useFetch(
	() => `/api/activities/${route.params.slug}`,
);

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
					v-for="field in MOOD_FIELDS"
					:key="field.key"
					readonly
					:model-value="activity[field.key]"
					:label="field.label"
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

			<!-- Only the owner sees the edit link (the API checks this again) -->
			<UiButton
				v-if="activity.isOwner"
				color="orange"
				:to="`/activities/${activity.slug}/edit`"
				class="w-full"
			>
				Edit activity
			</UiButton>
		</template>
	</div>
</template>
