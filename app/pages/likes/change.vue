<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
definePageMeta({ middleware: "auth" });

useHead({
	title: "Change likes",
});

const { profile, error: loadError } = await useProfile();
const { updateProfile } = useProfileActions();
const likes = ref<string[]>(
	profile.value?.likes.length
		? [...profile.value.likes]
		: Array(LIKES_COUNT).fill(""),
);
const errorMessage = ref("");
const updated = ref(false);

async function saveLikes() {
	errorMessage.value = "";
	try {
		await updateProfile({ likes: likes.value });
		updated.value = true;
	} catch (error) {
		errorMessage.value = apiErrorMessage(error);
	}
}
</script>

<template>
	<div class="space-y-4">
		<NavHeader title="Change likes" back="/profile" />
		<UiAlert v-if="loadError" type="error">
			{{ apiErrorMessage(loadError) }}
		</UiAlert>
		<UiAlert v-else-if="updated" type="success">
			Your likes have been updated.
		</UiAlert>
		<form v-else class="space-y-4" @submit.prevent="saveLikes">
			<ProfileLikesInputs v-model="likes" />
			<UiAlert v-if="errorMessage" type="error">
				{{ errorMessage }}
			</UiAlert>
			<UiButton color="orange" class="w-full" type="submit">
				Save likes
			</UiButton>
		</form>
	</div>
</template>
