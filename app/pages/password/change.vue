<script setup lang="ts">
useHead({
	title: "Change password",
});

// Logged-in only. The Auth server checks current_password, because
// "require current password" is enabled in the Supabase project
const supabase = useSupabaseClient();
const currentPassword = ref("");
const newPassword = ref("");
const loading = ref(false);
const errorMessage = ref("");
const updated = ref(false);

const changePassword = async () => {
	loading.value = true;
	errorMessage.value = "";
	try {
		const { error } = await supabase.auth.updateUser({
			password: newPassword.value,
			current_password: currentPassword.value,
		});
		if (error) throw error;
		currentPassword.value = "";
		newPassword.value = "";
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
		<NavHeader title="Change password" back="/profile" />
		<UiAlert v-if="updated" type="success">
			Your password has been updated.
		</UiAlert>
		<form v-else class="space-y-4" @submit.prevent="changePassword">
			<UiInput
				v-model="currentPassword"
				type="password"
				placeholder="Current password"
				autocomplete="current-password"
				required
			/>
			<UiInput
				v-model="newPassword"
				type="password"
				placeholder="New password"
				autocomplete="new-password"
				required
			/>
			<AuthPasswordRules :password="newPassword" />
			<UiAlert v-if="errorMessage" type="error">
				{{ errorMessage }}
			</UiAlert>
			<UiButton
				color="orange"
				class="w-full"
				:disabled="loading || !isStrongPassword(newPassword)"
				type="submit"
			>
				{{ loading ? "Saving..." : "Save new password" }}
			</UiButton>
		</form>
	</div>
</template>
