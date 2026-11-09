<script setup lang="ts">
useHead({
	title: "Set new password",
});

// Landing page of the reset email (recovery session, no current password).
// Logged-in users change their password on /password/change instead.

const supabase = useSupabaseClient();
// Set by /auth/confirm after the reset link was verified
const user = useSupabaseUser();
const newPassword = ref("");
const loading = ref(false);
const errorMessage = ref("");
const updated = ref(false);

const updateUserPassword = async () => {
	loading.value = true;
	errorMessage.value = "";
	const { error } = await supabase.auth.updateUser({
		password: newPassword.value,
	});
	loading.value = false;
	if (error) {
		errorMessage.value = error.message;
		return;
	}
	newPassword.value = "";
	updated.value = true;
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader title="Set new password" :back="user ? '/profile' : '/login'" />
		<UiAlert v-if="updated">
			Your password has been updated.
		</UiAlert>
		<template v-else-if="!user">
			<UiAlert type="error">
				This link has expired, request a new one.
			</UiAlert>
			<UiButton to="/password/reset" class="w-full">
				Request new link
			</UiButton>
		</template>
		<form v-else class="space-y-4" @submit.prevent="updateUserPassword">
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
				:disabled="loading || !isStrongPassword(newPassword)"
				type="submit"
			>
				{{ loading ? "Saving..." : "Save new password" }}
			</UiButton>
		</form>
	</div>
</template>
