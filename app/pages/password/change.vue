<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
definePageMeta({ middleware: "auth" });

useHead({
	title: "Change password",
});

// Logged-in only. The Auth server checks the current password (useAuth.ts)
const { updatePassword } = useAuth();
const currentPassword = ref("");
const newPassword = ref("");
const errorMessage = ref("");
const updated = ref(false);
const loading = ref(false);

const savePassword = async () => {
	errorMessage.value = "";
	loading.value = true;
	try {
		await updatePassword(newPassword.value, currentPassword.value);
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
		<NavHeader close="/settings" title="Change password" />
		<template v-if="updated">
			<UiAlert type="success">Your password has been updated.</UiAlert>
			<UiActionBar>
				<UiButton to="/settings" variant="primary" class="w-full">
					Back to settings
				</UiButton>
			</UiActionBar>
		</template>
		<form v-else class="space-y-4" @submit.prevent="savePassword">
			<UiFieldGroup>
				<UiInput
					v-model="currentPassword"
					label="Current password"
					type="password"
					autocomplete="current-password"
					required
				/>
				<UiInput
					v-model="newPassword"
					label="New password"
					type="password"
					autocomplete="new-password"
					required
				/>
			</UiFieldGroup>
			<AuthPasswordRules :password="newPassword" />
			<UiActionBar>
				<UiAlert v-if="errorMessage" type="error">
					{{ errorMessage }}
				</UiAlert>
				<UiButton
					variant="success"
					class="w-full"
					:disabled="loading || !isStrongPassword(newPassword)"
					type="submit"
				>
					{{ loading ? "Saving..." : "Save new password" }}
				</UiButton>
			</UiActionBar>
		</form>
	</div>
</template>
