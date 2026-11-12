<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
definePageMeta({ middleware: "auth" });

useHead({
	title: "Calendar",
});

const { activities, error } = await useCalendar();
</script>

<template>
	<div class="space-y-4">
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
					<ActivityCard
						:name="activity.name"
						:slug="activity.slug"
						:status="activity.status"
						:full="activity.full"
					/>
				</li>
			</ul>
		</template>
	</div>
</template>
