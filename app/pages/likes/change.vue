<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
definePageMeta({ middleware: "auth" });

useHead({
	title: "Change likes",
});

const { profile, error: loadError } = await useProfile();
const { updateProfile } = useProfileActions();
const likes = ref(likesToEdit(profile.value));
const errorMessage = ref("");
const updated = ref(false);
const loading = ref(false);

const saveLikes = async () => {
	errorMessage.value = "";
	loading.value = true;
	try {
		await updateProfile({ likes: likes.value });
		updated.value = true;
	} catch (error) {
		errorMessage.value = apiErrorMessage(error);
	} finally {
		loading.value = false;
	}
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader close="/profile" />
		<UiPageTitle title="Change likes" />
		<UiAlert v-if="loadError" type="error">
			{{ apiErrorMessage(loadError) }}
		</UiAlert>
		<UiAlert v-else-if="updated" type="success">
			Your likes have been updated.
		</UiAlert>
		<form v-else class="space-y-4" @submit.prevent="saveLikes">
			<ProfileLikesInputs v-model="likes" />
			<UiActionBar>
				<UiAlert v-if="errorMessage" type="error">
					{{ errorMessage }}
				</UiAlert>
				<UiButton
					variant="primary"
					class="w-full shadow-lg"
					type="submit"
					:disabled="loading"
				>
					{{ loading ? "Saving..." : "Save likes" }}
				</UiButton>
			</UiActionBar>
		</form>
	</div>
</template>
