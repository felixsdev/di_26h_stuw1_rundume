<script setup lang="ts">
const { t } = useI18n();
useHead({
	title: () => t("password.updateTitle"),
});

// Landing page of the reset email (recovery session, no current password).
// Logged-in users change their password on /password/change instead.

// user: set by /auth/confirm after the reset link was verified
const { user, updatePassword, signOut } = useAuth();
const newPassword = ref("");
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

const { run, pending, error } = useAction();

const savePassword = () =>
	run(async () => {
		// No current password: the reset session skips that check
		await updatePassword(newPassword.value);
		// Set first, so the "link expired" state doesn't flash after sign-out
		newPassword.value = "";
		updated.value = true;
		// End the reset session: it skips the "require current password" check
		await signOut();
	});
</script>

<template>
	<div class="space-y-4">
		<NavHeader
			:close="user ? '/settings' : '/login'"
			:title="$t('password.updateTitle')"
			:profile="false"
		/>
		<template v-if="updated">
			<UiAlert type="success">
				{{ $t("password.updatedSignIn") }}
			</UiAlert>
			<UiActionBar>
				<UiButton to="/login" variant="primary" class="w-full">
					{{ $t("common.signIn") }}
				</UiButton>
			</UiActionBar>
		</template>
		<template v-else-if="!user">
			<UiAlert type="error">
				{{ $t("password.linkExpired") }}
			</UiAlert>
			<UiActionBar>
				<UiButton to="/password/reset" variant="primary" class="w-full">
					{{ $t("confirm.requestNewLink") }}
				</UiButton>
			</UiActionBar>
		</template>
		<form v-else class="space-y-4" @submit.prevent="savePassword">
			<UiInput
				v-model="newPassword"
				:label="$t('password.new')"
				type="password"
				autocomplete="new-password"
				required
			/>
			<AuthPasswordRules :password="newPassword" />
			<UiActionBar>
				<UiAlert v-if="error" type="error">
					{{ error }}
				</UiAlert>
				<UiButton
					variant="success"
					class="w-full"
					:disabled="pending || !isStrongPassword(newPassword)"
					type="submit"
				>
					{{ pending ? $t("common.saving") : $t("password.save") }}
				</UiButton>
			</UiActionBar>
		</form>
	</div>
</template>
