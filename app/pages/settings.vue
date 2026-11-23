<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
definePageMeta({ middleware: "auth" });

useHead({
	title: "Settings",
});

// Account settings, behind the gear on /profile
const { user, signOut } = useAuth();
const { deleteAccount } = useProfileActions();
const loggingOut = ref(false);

// signOut never throws (useAuth.ts)
const onLogout = async () => {
	loggingOut.value = true;
	await signOut();
	loggingOut.value = false;
	return navigateTo("/login");
};

const onDeleteAccount = async () => {
	await deleteAccount();
	return navigateTo("/", { replace: true });
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader back="/profile" />
		<UiPageTitle title="Settings" :subtitle="user?.email" />
		<ul class="space-y-2">
			<li>
				<UiLinkRow to="/username/change">Change username</UiLinkRow>
			</li>
			<li>
				<UiLinkRow to="/email/change">Change email</UiLinkRow>
			</li>
			<li>
				<UiLinkRow to="/password/change">Change password</UiLinkRow>
			</li>
			<li>
				<UiLinkRow to="/password/reset">Reset password via email</UiLinkRow>
			</li>
		</ul>
		<UiButton
			variant="danger"
			class="w-full"
			:disabled="loggingOut"
			@click="onLogout"
		>
			{{ loggingOut ? "Logging out..." : "Logout" }}
		</UiButton>
		<UiConfirmButton
			label="Delete account"
			question="Delete your account and all your activities? This can't be undone."
			cancel-label="Cancel"
			confirm-label="Yes, delete account"
			loading-label="Deleting..."
			:action="onDeleteAccount"
		/>
	</div>
</template>
