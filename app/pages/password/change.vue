<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
definePageMeta({ middleware: "auth" });

const { t } = useI18n();
useHead({
	title: () => t("password.changeTitle"),
});

// Logged-in only. The Auth server checks the current password (useAuth.ts)
const { updatePassword } = useAuth();
const currentPassword = ref("");
const newPassword = ref("");
const updated = ref(false);
const { run, pending, error } = useAction();

const savePassword = () =>
	run(async () => {
		await updatePassword(newPassword.value, currentPassword.value);
		currentPassword.value = "";
		newPassword.value = "";
		updated.value = true;
	});
</script>

<template>
	<div class="space-y-4">
		<NavHeader
			close="/settings"
			:title="$t('password.changeTitle')"
			:profile="false"
		/>
		<template v-if="updated">
			<UiAlert type="success">{{ $t("password.updated") }}</UiAlert>
			<UiActionBar>
				<UiButton to="/settings" variant="primary" class="w-full">
					{{ $t("email.backToSettings") }}
				</UiButton>
			</UiActionBar>
		</template>
		<form v-else class="space-y-4" @submit.prevent="savePassword">
			<UiFieldGroup>
				<UiInput
					v-model="currentPassword"
					:label="$t('password.current')"
					type="password"
					autocomplete="current-password"
					required
				/>
				<UiInput
					v-model="newPassword"
					:label="$t('password.new')"
					type="password"
					autocomplete="new-password"
					required
				/>
			</UiFieldGroup>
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
