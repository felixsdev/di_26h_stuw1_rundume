<script setup lang="ts">
useHead({
	title: "Calendar",
});

const { data: activities, error } = await useFetch("/api/calendar");
</script>

<template>
	<main class="space-y-4 px-4 py-6">
		<NavHeader title="Calendar" />

		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>

		<template v-else-if="activities">
			<p v-if="activities.length === 0" class="text-sm text-gray-500">
				No activities yet.
			</p>
			<ul v-else class="space-y-2">
				<li v-for="activity in activities" :key="activity.id">
					<ActivityCard :name="activity.name" :slug="activity.slug" />
				</li>
			</ul>
		</template>
	</main>
</template>
