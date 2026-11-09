<script setup lang="ts">
useHead({
	title: "Change password",
});

// Logged-in only. Supabase ignores current_password unless the Auth server
// has GOTRUE_SECURITY_UPDATE_PASSWORD_REQUIRE_CURRENT_PASSWORD enabled, so we
// first verify it by signing in again with the user's email
const supabase = useSupabaseClient();
const user = useSupabaseUser();
const currentPassword = ref("");
const newPassword = ref("");
const loading = ref(false);
const errorMessage = ref("");
const updated = ref(false);

const changePassword = async () => {
	loading.value = true;
	errorMessage.value = "";

	const email = user.value?.email;
	if (!email) {
		loading.value = false;
		errorMessage.value = "No email found for this account.";
		return;
	}
	const { error: signInError } = await supabase.auth.signInWithPassword({
		email,
		password: currentPassword.value,
	});
	if (signInError) {
		loading.value = false;
		errorMessage.value = "Current password is incorrect.";
		return;
	}

	const { error } = await supabase.auth.updateUser({
		password: newPassword.value,
		current_password: currentPassword.value,
	});
	loading.value = false;
	if (error) {
		errorMessage.value = error.message;
		return;
	}
	currentPassword.value = "";
	newPassword.value = "";
	updated.value = true;
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader title="Change password" back="/profile" />
		<UiAlert v-if="updated">
			Your password has been updated.
		</UiAlert>
		<form v-else class="space-y-4" @submit.prevent="changePassword">
			<UiInput
				v-model="currentPassword"
				type="password"
				placeholder="Current password"
				autocomplete="current-password"
			/>
			<UiInput
				v-model="newPassword"
				type="password"
				placeholder="New password"
				autocomplete="new-password"
			/>
			<AuthPasswordRules :password="newPassword" />
			<UiAlert v-if="errorMessage" type="error">
				{{ errorMessage }}
			</UiAlert>
			<UiButton
				color="orange"
				class="w-full"
				:disabled="loading || !currentPassword || !isStrongPassword(newPassword)"
				type="submit"
			>
				{{ loading ? "Saving..." : "Save new password" }}
			</UiButton>
		</form>
	</div>
</template>
