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

// A session from an email link has "otp" in its sign-in methods (amr, either
// strings or { method } entries). Any other session needs the current
// password, so it goes to /password/change
const methods = (user.value?.amr ?? []).map((entry) =>
	typeof entry === "string" ? entry : entry.method,
);
if (user.value && !methods.some((m) => m === "otp" || m === "recovery")) {
	await navigateTo("/password/change", { replace: true });
}

const updateUserPassword = async () => {
	loading.value = true;
	errorMessage.value = "";
	try {
		const { error } = await supabase.auth.updateUser({
			password: newPassword.value,
		});
		if (error) throw error;
		// Set first, so the "link expired" state doesn't flash after sign-out
		newPassword.value = "";
		updated.value = true;
		// End the reset session: it skips the "require current password" check
		await supabase.auth.signOut({ scope: "local" });
	} catch (error) {
		errorMessage.value = apiErrorMessage(error);
	} finally {
		loading.value = false;
	}
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader title="Set new password" :back="user ? '/profile' : '/login'" />
		<template v-if="updated">
			<UiAlert type="success">
				Your password has been updated. Sign in with your new password.
			</UiAlert>
			<UiButton to="/login" class="w-full"> Sign in </UiButton>
		</template>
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
