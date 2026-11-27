<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts. No bottom nav (focus
// layout): the form's action bar sits at the bottom instead
definePageMeta({ middleware: "auth", layout: "focus" });

useHead({
	title: "New activity",
});

const { createActivity, saveActivityPhoto } = useActivityActions();

// The photo goes up once the activity exists. If only that fails, the
// activity is there already: sending the form again would create it twice,
// so the edit page opens to try the photo again
const onCreate = async (values: ActivityInput, photo: PhotoChange) => {
	const { slug } = await createActivity(values);
	try {
		await saveActivityPhoto(slug, photo);
	} catch {
		return navigateTo(`/activities/${slug}/edit?photo=failed`, {
			replace: true,
		});
	}
	return navigateTo("/calendar");
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader close="/calendar" />
		<UiPageTitle title="New activity" />
		<ActivityForm
			submit-label="Create activity"
			loading-label="Creating..."
			:save="onCreate"
		/>
	</div>
</template>
