<script setup lang="ts">
useHead({
	title: "Calendar",
});

// Forward the auth cookie so the server route knows the user during SSR
const { data: activities, error } = await useFetch("/api/calendar", {
	headers: useRequestHeaders(["cookie"]),
});
</script>

<template>
	<main class="space-y-4 px-4 py-6">
		<NavHeader title="Calendar" />

		<p
			v-if="error"
			class="border border-gray-200 bg-gray-100 p-4 text-base"
		>
			{{ error.statusMessage || error.message }}
		</p>

		<template v-else-if="activities">
			<p v-if="activities.length === 0" class="text-sm text-gray-500">
				No activities yet.
			</p>
			<ul v-else class="space-y-2">
				<li v-for="activity in activities" :key="activity.id">
					<CardActivity :name="activity.name" :slug="activity.slug" />
				</li>
			</ul>
		</template>
	</main>
</template>
