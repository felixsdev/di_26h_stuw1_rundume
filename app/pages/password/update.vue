<script setup lang="ts">
useHead({
	title: "Set new password",
});

// Landing page of the reset email (recovery session, no current password).
// Logged-in users change their password on /password/change instead.

// user: set by /auth/confirm after the reset link was verified
const { user, updatePassword, signOut } = useAuth();
const newPassword = ref("");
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

const loading = ref(false);

const savePassword = async () => {
	errorMessage.value = "";
	loading.value = true;
	try {
		// No current password: the reset session skips that check
		await updatePassword(newPassword.value);
		// Set first, so the "link expired" state doesn't flash after sign-out
		newPassword.value = "";
		updated.value = true;
		// End the reset session: it skips the "require current password" check
		await signOut();
	} catch (error) {
		errorMessage.value = apiErrorMessage(error);
	} finally {
		loading.value = false;
	}
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader :close="user ? '/profile' : '/login'" />
		<UiPageTitle title="Set new password" />
		<template v-if="updated">
			<UiAlert type="success">
				Your password has been updated. Sign in with your new password.
			</UiAlert>
			<UiActionBar>
				<UiButton to="/login" variant="primary" class="w-full shadow-lg">
					Sign in
				</UiButton>
			</UiActionBar>
		</template>
		<template v-else-if="!user">
			<UiAlert type="error">
				This link has expired, request a new one.
			</UiAlert>
			<UiActionBar>
				<UiButton
					to="/password/reset"
					variant="primary"
					class="w-full shadow-lg"
				>
					Request new link
				</UiButton>
			</UiActionBar>
		</template>
		<form v-else class="space-y-4" @submit.prevent="savePassword">
			<UiInput
				v-model="newPassword"
				label="New password"
				type="password"
				autocomplete="new-password"
				required
			/>
			<AuthPasswordRules :password="newPassword" />
			<UiActionBar>
				<UiAlert v-if="errorMessage" type="error">
					{{ errorMessage }}
				</UiAlert>
				<UiButton
					variant="primary"
					class="w-full shadow-lg"
					:disabled="loading || !isStrongPassword(newPassword)"
					type="submit"
				>
					{{ loading ? "Saving..." : "Save new password" }}
				</UiButton>
			</UiActionBar>
		</form>
	</div>
</template>
