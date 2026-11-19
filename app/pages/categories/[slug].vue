<script setup lang="ts">
const route = useRoute();

// Pass a getter, so the data is refetched when the slug changes.
// [slug] matches a single route segment, so it is always a string
const { category, error } = await useCategory(
	() => route.params.slug as string,
);

// A missing category gets the real 404 page (error.vue), like an unknown URL
if (error.value?.status === 404) {
	throw createError({
		status: 404,
		statusText: "Category not found",
		fatal: true,
	});
}

// Getter so the title updates once the data has loaded
useHead({
	title: () => category.value?.name,
});
</script>

<template>
	<div class="space-y-4">
		<NavHeader
			:title="category?.name"
			:icon="category?.icon"
			back="/categories"
		/>

		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>

		<template v-else-if="category">
			<p v-if="category.activities.length === 0" class="text-sm text-gray-500">
				No upcoming activities in this category.
			</p>
			<ul v-else class="space-y-2">
				<li v-for="activity in category.activities" :key="activity.id">
					<ActivityCard
						:name="activity.name"
						:slug="activity.slug"
						:status="activity.status"
						:full="activity.full"
						:starts-at="activity.starts_at"
						:ends-at="activity.ends_at"
					/>
				</li>
			</ul>
		</template>
	</div>
</template>
