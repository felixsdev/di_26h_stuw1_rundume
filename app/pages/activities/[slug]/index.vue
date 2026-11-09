<script setup lang="ts">
const route = useRoute();

// Getter URL so the data reloads when navigating between activities
const { data: activity, error } = await useFetch(
	() => `/api/activities/${route.params.slug}`,
);

// Only the owner sees the edit link (the API checks this again)
const isOwner = computed(() => !!activity.value?.isOwner);

// Same labels as the form in app/pages/activities/new.vue
const moodFields = [
	{ key: "mood_energy", label: "Energy" },
	{ key: "mood_social", label: "Social" },
	{ key: "mood_adventure", label: "Adventure" },
] as const;

// Getter so the title updates once the data has loaded
useHead({
	title: () => activity.value?.name,
});
</script>

<template>
	<main class="space-y-4 px-4 py-6">
		<NavHeader :title="activity?.name" back="/categories" />

		<p v-if="error" class="border border-gray-200 bg-gray-100 p-4 text-base">
			{{ error.statusMessage || error.message }}
		</p>

		<template v-else-if="activity">
			<p class="whitespace-pre-line text-base">{{ activity.description }}</p>

			<section class="space-y-4">
				<MoodScale
					v-for="field in moodFields"
					:key="field.key"
					:value="activity[field.key]"
					:label="field.label"
				/>
			</section>

			<section v-if="activity.categories.length" class="space-y-2">
				<h2 class="pb-2 text-lg font-semibold">Categories</h2>
				<ul class="space-y-2">
					<li v-for="category in activity.categories" :key="category.id">
						<CardCategory
							:name="category.name"
							:slug="category.slug"
							:icon="category.icon"
						/>
					</li>
				</ul>
			</section>

			<ButtonApp
				v-if="isOwner"
				color="orange"
				:to="`/activities/${activity.slug}/edit`"
				class="w-full"
			>
				Edit activity
			</ButtonApp>
		</template>
	</main>
</template>
