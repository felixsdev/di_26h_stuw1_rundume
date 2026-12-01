<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
definePageMeta({ middleware: "auth" });

useHead({
	title: "Settings",
});

// Account settings, behind the gear on /profile
const { signOut } = useAuth();
const { deleteAccount } = useProfileActions();
const signingOut = ref(false);

// signOut never throws (useAuth.ts)
const onSignOut = async () => {
	signingOut.value = true;
	await signOut();
	signingOut.value = false;
	return navigateTo("/login");
};

// Delete account: the row opens a popup that asks first
const deleteOpen = ref(false);
const { run, pending: deleting, error: deleteError } = useAction();

const onDeleteAccount = () =>
	run(async () => {
		await deleteAccount();
		await navigateTo("/", { replace: true });
	});
</script>

<template>
	<div class="space-y-4">
		<NavHeader back="/profile" title="Settings" />
		<div class="space-y-8">
			<UiSettingsGroup title="General">
				<UiSettingsRow
					icon="nav:globe"
					blob="dot:sky-blue"
					color="text-sky-blue"
					soon
				>
					Language
				</UiSettingsRow>
				<UiSettingsRow
					icon="nav:ruler"
					blob="dot:vanilla-1"
					color="text-vanilla"
					soon
				>
					Units
				</UiSettingsRow>
				<UiSettingsRow
					icon="nav:bell"
					blob="dot:peach-1"
					color="text-peach"
					soon
				>
					Push notifications
				</UiSettingsRow>
			</UiSettingsGroup>

			<UiSettingsGroup title="Account">
				<UiSettingsRow
					icon="nav:pencil"
					blob="dot:peach-2"
					color="text-peach"
					to="/profile/edit"
				>
					Edit profile
				</UiSettingsRow>
				<UiSettingsRow
					icon="nav:at"
					blob="dot:mint"
					color="text-mint"
					to="/username/change"
				>
					Change username
				</UiSettingsRow>
				<UiSettingsRow
					icon="nav:mail"
					blob="dot:lavender"
					color="text-lavender"
					to="/email/change"
				>
					Change email
				</UiSettingsRow>
				<UiSettingsRow
					icon="nav:key"
					blob="dot:vanilla-2"
					color="text-vanilla"
					to="/password/change"
				>
					Change password
				</UiSettingsRow>
				<UiSettingsRow
					icon="nav:send"
					blob="dot:pink-2"
					color="text-pink"
					to="/password/reset"
				>
					Reset password via email
				</UiSettingsRow>
				<UiSettingsRow
					icon="nav:log-out"
					blob="dot:peach-3"
					color="text-peach"
					:disabled="signingOut"
					@click="onSignOut"
				>
					{{ signingOut ? "Signing out..." : "Sign out" }}
				</UiSettingsRow>
				<UiSettingsRow
					icon="nav:trash"
					blob="dot:pink-3"
					color="text-pink"
					@click="deleteOpen = true"
				>
					Delete account
				</UiSettingsRow>
			</UiSettingsGroup>

			<UiSettingsGroup title="Safety">
				<UiSettingsRow
					icon="nav:user-blocked"
					blob="dot:lilac"
					color="text-lilac"
					soon
				>
					Blocked profiles
				</UiSettingsRow>
				<UiSettingsRow
					icon="nav:shield"
					blob="dot:sage"
					color="text-sage"
					to="/safety"
				>
					Tips for safe meetups
				</UiSettingsRow>
			</UiSettingsGroup>

			<UiSettingsGroup title="Help">
				<UiSettingsRow
					icon="nav:lifebuoy"
					blob="dot:coral"
					color="text-coral"
					soon
				>
					Support
				</UiSettingsRow>
				<UiSettingsRow
					icon="nav:lock"
					blob="dot:sky-blue"
					color="text-sky-blue"
					soon
				>
					Privacy policy
				</UiSettingsRow>
			</UiSettingsGroup>
		</div>

		<UiDialog v-model:open="deleteOpen" title="Delete account">
			<div class="space-y-4">
				<p class="text-base font-medium">
					Delete your account and all your activities? This can't be undone.
				</p>
				<UiAlert v-if="deleteError" type="error">{{ deleteError }}</UiAlert>
				<div class="grid grid-cols-2 gap-2">
					<UiButton :disabled="deleting" @click="deleteOpen = false">
						Cancel
					</UiButton>
					<UiButton
						variant="danger-solid"
						:disabled="deleting"
						@click="onDeleteAccount"
					>
						{{ deleting ? "Deleting..." : "Yes, delete" }}
					</UiButton>
				</div>
			</div>
		</UiDialog>
	</div>
</template>
