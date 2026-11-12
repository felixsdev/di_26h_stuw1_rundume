<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
definePageMeta({ middleware: "auth" });

useHead({
	title: "New activity",
});

const createActivity = async (values: ActivityInput) => {
	await $fetch("/api/activities", { method: "POST", body: values });
	return navigateTo("/calendar");
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader title="New activity" back="/calendar" />
		<ActivityForm
			color="green"
			submit-label="Create activity"
			loading-label="Creating..."
			:save="createActivity"
		/>
	</div>
</template>
