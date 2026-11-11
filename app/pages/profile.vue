<script setup lang="ts">
useHead({
	title: "Profile",
});

// Listed in redirectOptions.include (nuxt.config.ts), so logged-out visitors are sent to /login
const supabase = useSupabaseClient();
const user = useSupabaseUser();
const { data: profile, error } = await useFetch("/api/profile");

const deleteAccount = async () => {
	await $fetch("/api/profile", { method: "DELETE" });
	// The login no longer exists, so only the session in this browser is left
	await supabase.auth.signOut({ scope: "local" });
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
				<UiLinkRow to="/email/change">Change email</UiLinkRow>
			</li>
			<li>
				<UiLinkRow to="/password/change">Change password</UiLinkRow>
			</li>
			<li>
				<UiLinkRow to="/password/reset">Reset password via email</UiLinkRow>
			</li>
		</ul>
		<AuthLogoutButton />
		<UiConfirmButton
			label="Delete account"
			question="Delete your account and all your activities? This can't be undone."
			loading-label="Deleting..."
			:action="deleteAccount"
		/>
	</div>
</template>
