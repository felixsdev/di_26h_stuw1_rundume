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
		<NavHeader title="Profile" />
		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>
		<section v-else class="border border-gray-200 bg-gray-100 p-4">
			<div class="min-w-0 space-y-1">
				<p class="truncate text-lg font-semibold text-gray-950">
					{{ profile?.username }}
				</p>
				<ul v-if="profile?.likes.length" class="flex flex-wrap gap-2 py-1">
					<li v-for="like in profile.likes" :key="like">
						<UiTag>{{ like }}</UiTag>
					</li>
				</ul>
				<p
					v-if="user?.email"
					class="flex items-center gap-1.5 text-sm text-gray-500"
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
			color="red"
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
