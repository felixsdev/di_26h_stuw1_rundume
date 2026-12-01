<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
definePageMeta({ middleware: "auth" });

useHead({
	title: "Change username",
});

const { profile, error: loadError } = await useProfile({ lazy: false });
const { updateProfile } = useProfileActions();
const username = ref(profile.value?.username ?? "");
const errorMessage = ref("");
const updated = ref(false);
const loading = ref(false);

const saveUsername = async () => {
	errorMessage.value = "";
	loading.value = true;
	try {
		await updateProfile({ username: username.value });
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
		<NavHeader close="/settings" title="Change username" />
		<UiAlert v-if="loadError" type="error">
			{{ apiErrorMessage(loadError) }}
		</UiAlert>
		<template v-else-if="updated">
			<UiAlert type="success">Your username has been updated.</UiAlert>
			<UiActionBar>
				<UiButton to="/settings" variant="primary" class="w-full">
					Back to settings
				</UiButton>
			</UiActionBar>
		</template>
		<form v-else class="space-y-4" @submit.prevent="saveUsername">
			<ProfileUsernameInput v-model="username" />
			<UiActionBar>
				<UiAlert v-if="errorMessage" type="error">
					{{ errorMessage }}
				</UiAlert>
				<UiButton
					variant="success"
					class="w-full"
					type="submit"
					:disabled="loading"
				>
					{{ loading ? "Saving..." : "Save new username" }}
				</UiButton>
			</UiActionBar>
		</form>
	</div>
</template>
