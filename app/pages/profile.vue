<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
definePageMeta({ middleware: "auth" });

useHead({
	title: "Profile",
});

const { user, signOut } = useAuth();
const { profile, error } = await useProfile();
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
		<NavHeader />
		<UiPageTitle title="Profile" />
		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>
		<section v-else class="flex items-start gap-4 rounded-card bg-white p-4">
			<UiAvatar
				v-if="profile"
				:name="profile.username"
				class="size-12 text-section"
			/>
			<div class="min-w-0 flex-1 space-y-2">
				<p class="truncate font-display text-section font-bold text-brown">
					{{ profile?.username }}
				</p>
				<ul v-if="profile?.likes.length" class="flex flex-wrap gap-2">
					<li v-for="like in profile.likes" :key="like">
						<UiTag type="interest">{{ like }}</UiTag>
					</li>
				</ul>
				<p
					v-if="user?.email"
					class="flex items-center gap-2 text-sm text-muted"
				>
					<Icon name="lucide:mail" class="size-4 shrink-0" />
					<span class="truncate">{{ user.email }}</span>
				</p>
			</div>
		</section>
		<ul class="space-y-2">
			<li>
				<UiLinkRow to="/username/change">Change username</UiLinkRow>
			</li>
			<li>
				<UiLinkRow to="/likes/change">Change likes</UiLinkRow>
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
